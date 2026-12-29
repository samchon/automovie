import type { IAutoMovieDeliveryFormat } from "@automovie/interface";

/**
 * Read the `format` of a declared delivery: the name of one that ships with
 * `render`, or a whole record written in JSON.
 *
 * Only the shape of a record is checked here. `render` refuses a container,
 * codec, encoder and pixel format that do not go together before it draws. The
 * container is MP4 or QuickTime, whose boxes the delivery audits read.
 *
 * @param at The place of the declaration, for a refusal.
 * @param name The name of the format when a record states none.
 * @param shipped The formats that ship, by name.
 * @throws For an unknown name, and for a missing, unknown or wrong field.
 */
export function readDeliveryFormat(
  at: string,
  name: string,
  value: unknown,
  shipped: Readonly<Record<string, IAutoMovieDeliveryFormat>>,
): IAutoMovieDeliveryFormat {
  if (typeof value === "string") {
    if (!Object.hasOwn(shipped, value))
      throw new Error(
        `${at} "${value}" is unknown; use ${Object.keys(shipped).join(", ")}, or write the format as an object.`,
      );
    return shipped[value]!;
  }
  const format: unknown =
    typeof value === "object" && value !== null && !Array.isArray(value)
      ? { name, ...value }
      : value;
  FORMAT(format, at);
  return format as IAutoMovieDeliveryFormat;
}

/** Refuse a value that is not what the check describes. */
type Check = (value: unknown, at: string) => void;

function check(meaning: string, test: (value: unknown) => boolean): Check {
  return (value: unknown, at: string): void => {
    if (!test(value)) throw new Error(`${at} must be ${meaning}.`);
  };
}

/** An object of these fields; those of `optional` may be absent. */
function record(
  required: Readonly<Record<string, Check>>,
  optional: Readonly<Record<string, Check>> = {},
): Check {
  const fields: Readonly<Record<string, Check>> = { ...required, ...optional };
  return (value: unknown, at: string): void => {
    OBJECT(value, at);
    const given: Readonly<Record<string, unknown>> = value as Readonly<
      Record<string, unknown>
    >;
    for (const field of Object.keys(given))
      if (!Object.hasOwn(fields, field))
        throw new Error(
          `${at}.${field} is unknown; use ${Object.keys(fields).join(", ")}.`,
        );
    for (const [field, verify] of Object.entries(fields))
      if (given[field] !== undefined || Object.hasOwn(required, field))
        verify(given[field], `${at}.${field}`);
  };
}

const OBJECT: Check = check(
  "an object",
  (value: unknown): boolean =>
    typeof value === "object" && value !== null && !Array.isArray(value),
);
const TEXT: Check = check(
  "a text",
  (value: unknown): boolean => typeof value === "string" && value.trim() !== "",
);
const AMOUNT: Check = check(
  "a number of zero or more",
  (value: unknown): boolean =>
    // A JSON exponent can overflow when the manifest is decoded.
    typeof value === "number" && value >= 0 && value !== Infinity,
);
const COUNT: Check = check(
  "a whole number of one or more",
  (value: unknown): boolean => Number.isSafeInteger(value) && Number(value) >= 1,
);
const OPTION: Check = check(
  "a text or a number",
  (value: unknown): boolean => typeof value === "string" || typeof value === "number",
);
const QUALITY: Check = record({ type: TEXT, crf: AMOUNT });
const BIT_RATE: Check = record(
  { type: TEXT, average: COUNT },
  { maximum: COUNT, buffer: COUNT },
);
const OPTIONS: Check = (value: unknown, at: string): void => {
  OBJECT(value, at);
  for (const [name, option] of Object.entries(value as object))
    OPTION(option, `${at}.${name}`);
};
const RATE: Check = (value: unknown, at: string): void => {
  OBJECT(value, at);
  const type: unknown = (value as { type?: unknown }).type;
  if (type === "quality") QUALITY(value, at);
  else if (type === "bit-rate") BIT_RATE(value, at);
  else throw new Error(`${at}.type must be quality or bit-rate.`);
};
const AUDIO: Check = record(
  { encoder: TEXT, codec: TEXT, sampleRate: COUNT, channels: COUNT },
  { layout: TEXT, bitRate: COUNT, options: OPTIONS },
);

const FORMAT: Check = record({
  name: TEXT,
  container: check(
    "mp4 or mov",
    (value: unknown): boolean => value === "mp4" || value === "mov",
  ),
  video: record(
    {
      encoder: TEXT,
      codec: TEXT,
      pixelFormat: TEXT,
      color: record({
        primaries: COUNT,
        transfer: COUNT,
        matrix: COUNT,
        fullRange: check(
          "true or false",
          (value: unknown): boolean => typeof value === "boolean",
        ),
      }),
    },
    {
      light: record({ maximumContent: AMOUNT, maximumFrameAverage: AMOUNT }),
      rate: RATE,
      keyFrames: COUNT,
      tag: check(
        "four characters",
        (value: unknown): boolean =>
          typeof value === "string" && value.length === 4,
      ),
      options: OPTIONS,
    },
  ),
  audio: (value: unknown, at: string): void => {
    if (value !== null) AUDIO(value, at);
  },
});
