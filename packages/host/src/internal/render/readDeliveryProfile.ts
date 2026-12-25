import type { IAutoMovieDeliveryFormat } from "@automovie/interface";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { assertFolderName } from "../production/layout/assertFolderName";
import { readProductionSettings } from "../production/readProductionSettings";
import { DELIVERY_PROFILES } from "./DELIVERY_PROFILES";
import { readDeliveryFormat } from "./readDeliveryFormat";

/**
 * Read one delivery by name: a shipped one, or one the production declares
 * under `automovie.deliveries` in its `package.json`.
 *
 * A declared delivery starts from the shipped `base` it names and may change
 * its `suffix`, its `format` (container, codecs, pixel format and colour), its
 * `crf`, its `audio` (`film` or `none`) and the content `checks` it reports.
 * Its files lie in a folder of its own name, so two deliveries of one film
 * never replace each other's report.
 *
 * @param formats The formats `render` ships, which `format` may name.
 * @throws For an unknown name or a malformed declaration.
 */
export function readDeliveryProfile(
  root: string,
  name: string,
  formats: Readonly<Record<string, IAutoMovieDeliveryFormat>>,
): AutoMovieHostRender.IDeliveryProfile {
  const declared: Readonly<Record<string, unknown>> = readDeclarations(root);
  if (isShipped(name)) return DELIVERY_PROFILES[name];
  if (!Object.hasOwn(declared, name))
    throw new Error(
      `Delivery "${name}" is unknown; use ${[...Object.keys(DELIVERY_PROFILES), ...Object.keys(declared)].join(", ")}, or declare it under automovie.deliveries in package.json.`,
    );
  const at: string = `automovie.deliveries.${name}`;
  assertFolderName(name, "Delivery");
  if (name.includes("/") || RESERVED.has(name.toLowerCase()))
    throw new Error(`${at} needs another name; its folder is taken.`);

  const given: Readonly<Record<string, unknown>> = asObject(declared[name], at);
  for (const field of Object.keys(given))
    if (!FIELDS.includes(field))
      throw new Error(`${at}.${field} is unknown; use ${FIELDS.join(", ")}.`);
  if (typeof given.base !== "string" || !isShipped(given.base))
    throw new Error(
      `${at}.base must be ${Object.keys(DELIVERY_PROFILES).join(" or ")}.`,
    );
  const base: AutoMovieHostRender.IDeliveryProfile =
    DELIVERY_PROFILES[given.base];
  if (given.format !== undefined && base.background === "transparent")
    throw new Error(`${at}.format does not apply; a layer keeps its drawn frames.`);
  const format: IAutoMovieDeliveryFormat | undefined =
    given.format === undefined
      ? undefined
      : readDeliveryFormat(`${at}.format`, name, given.format, formats);
  const suffix: string =
    given.suffix !== undefined
      ? readSuffix(at, given.suffix)
      : format === undefined
        ? base.suffix
        : `.${format.container}`;
  if (format !== undefined && !suffix.endsWith(`.${format.container}`))
    throw new Error(
      `${at}.suffix must end in .${format.container}, the container of its format.`,
    );
  return {
    name,
    folder: name,
    background: base.background,
    ...(given.audio === undefined
      ? {}
      : { audio: readAudio(at, base, given.audio) }),
    suffix,
    encoding:
      format !== undefined
        ? {
            ...base.encoding,
            delivery:
              given.crf === undefined
                ? format
                : {
                    ...format,
                    video: {
                      ...format.video,
                      rate: { type: "quality", crf: readRateFactor(at, given.crf) },
                    },
                  },
          }
        : given.crf === undefined
          ? base.encoding
          : { ...base.encoding, crf: readCrf(at, base, given.crf) },
    checks: given.checks === undefined ? base.checks : readChecks(at, given.checks),
  };
}

type Check = AutoMovieHostRender.IDeliveryProfile["checks"][number];

const FIELDS: readonly string[] = [
  "base",
  "suffix",
  "format",
  "crf",
  "audio",
  "checks",
];
const CHECKS: readonly Check[] = DELIVERY_PROFILES.film.checks;

/** The folders of a film that belong to the shipped deliveries and drafts. */
const RESERVED: ReadonlySet<string> = new Set([
  ...Object.values(DELIVERY_PROFILES).map(
    (profile: AutoMovieHostRender.IDeliveryProfile): string => profile.folder,
  ),
  "previews",
]);

function isShipped(name: string): name is keyof typeof DELIVERY_PROFILES {
  return Object.hasOwn(DELIVERY_PROFILES, name);
}

function readDeclarations(root: string): Readonly<Record<string, unknown>> {
  const { deliveries } = readProductionSettings(root);
  if (deliveries === undefined) return {};
  const declared: Readonly<Record<string, unknown>> = asObject(
    deliveries,
    "automovie.deliveries",
  );
  for (const name of Object.keys(declared))
    if (isShipped(name))
      throw new Error(
        `automovie.deliveries.${name} has the name of a shipped delivery; choose another.`,
      );
  return declared;
}

function asObject(
  value: unknown,
  at: string,
): Readonly<Record<string, unknown>> {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new Error(`${at} must be an object.`);
  return value as Readonly<Record<string, unknown>>;
}

/** Both containers hold the ISO base media boxes the delivery audits read. */
function readSuffix(at: string, value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^(?:\.[a-z0-9-]+)*\.(?:mp4|mov)$/u.test(value)
  )
    throw new Error(
      `${at}.suffix must end in .mp4 or .mov, such as ".web.mp4", in lowercase letters, digits and hyphens.`,
    );
  return value;
}

/**
 * x264 takes a constant rate factor up to 51 for eight-bit samples. At 0 it
 * encodes losslessly, in the High 4:4:4 Predictive profile instead of High.
 *
 * @reference x264, `encoder/encoder.c` and `encoder/set.c`,
 *   https://github.com/mirror/x264
 */
function readCrf(
  at: string,
  base: AutoMovieHostRender.IDeliveryProfile,
  value: unknown,
): number {
  if (base.background === "transparent")
    throw new Error(`${at}.crf does not apply; a layer keeps its drawn frames.`);
  if (typeof value !== "number" || !(value > 0 && value <= 51))
    throw new Error(`${at}.crf must be a number above 0 and at most 51.`);
  return value;
}

/** The factor of a stated format, whose upper limit `render` knows by encoder. */
function readRateFactor(at: string, value: unknown): number {
  if (typeof value !== "number" || !(value >= 0 && value < Infinity))
    throw new Error(`${at}.crf must be a number of zero or more.`);
  return value;
}

function readAudio(
  at: string,
  base: AutoMovieHostRender.IDeliveryProfile,
  value: unknown,
): "film" | "none" {
  if (value !== "film" && value !== "none")
    throw new Error(`${at}.audio must be film or none.`);
  if (value === "film" && base.background === "transparent")
    throw new Error(`${at}.audio must be none; a layer carries no sound.`);
  return value;
}

function readChecks(at: string, value: unknown): readonly Check[] {
  if (
    !Array.isArray(value) ||
    !value.every((entry: unknown): entry is Check =>
      CHECKS.some((check: Check): boolean => check === entry),
    )
  )
    throw new Error(`${at}.checks must list some of ${CHECKS.join(", ")}.`);
  return value;
}
