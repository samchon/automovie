import type {
  IAutoMovieConstraintError,
  IAutoMoviePlantChain,
  IAutoMovieRetargetContactProps,
  IAutoMovieRetargetSiteContact,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { contactSiteChain } from "./contactSiteChain";

/** Check the target sockets and schedule before sampling any support. */
export function validateSites(
  contacts: IAutoMovieRetargetContactProps,
  target: IAutoMovieSkeleton,
  duration: number,
  errors: IAutoMovieConstraintError[],
): void {
  const rate: number = contacts.sampleRate ?? 24;
  const sites = contacts.sites ?? [];
  function push(
    kind: IAutoMovieConstraintError["kind"],
    path: string,
    reason: string,
    value: unknown,
  ): void {
    errors.push({
      kind,
      path,
      reason,
      value,
      domain: "constraint",
      severity: "error",
      expected: "A valid site on one available target limb",
      fix: "Correct the contact schedule, socket or budget.",
    });
  }
  function range(
    path: string,
    value: number,
    min: number,
    max: number,
    label: string,
  ): void {
    if (!(Number.isFinite(value) && value >= min && value <= max))
      push(
        "range",
        path,
        label + " must be finite and in [" + min + ", " + max + "]",
        value,
      );
  }
  if (
    !(
      rate > 0 &&
      Number.isFinite(rate) &&
      Math.ceil(duration * rate) < 0xffff_ffff
    )
  )
    push(
      "range",
      "$input.contacts.sampleRate",
      "give a positive number of frames per second",
      rate,
    );
  const windows: [string, number, number][] = [];
  for (const [index, contact] of sites.entries()) {
    const base: string = `$input.contacts.sites[${index}]`;
    const {
      site,
      start,
      release,
      budget,
      turn,
    }: IAutoMovieRetargetSiteContact = contact;
    const { effector }: IAutoMoviePlantChain = contactSiteChain(site);
    const end: number = release ?? duration;
    if (contacts.sockets?.[site] === undefined)
      push(
        "type",
        `$input.contacts.sockets.${site}`,
        "give the target's socket for this contact point",
        null,
      );
    range(`${base}.start`, start, 0, duration, "contact start");
    if (release !== undefined)
      range(`${base}.release`, release, 0, duration, "contact release");
    if (end <= start)
      push(
        "temporal",
        `${base}.release`,
        "the release must follow the start",
        end,
      );
    range(`${base}.budget`, budget, 0, Infinity, "contact budget");
    if (turn !== undefined) range(`${base}.turn`, turn, 0, 180, "contact turn");
    if (
      windows.some(
        ([limb, from, to]): boolean =>
          limb === effector && start < to && end > from,
      )
    )
      push(
        "temporal",
        `${base}.start`,
        `the ${effector} already holds another contact at this time`,
        start,
      );
    if (contact.at && !Object.values(contact.at).every(Number.isFinite))
      push("range", base + ".at", "Supply a finite support point.", contact.at);
    windows.push([effector, start, end]);
    if (
      contacts.plants?.some(({ foot }): boolean => foot === effector) ||
      contacts.hands?.some(({ hand }): boolean => hand === effector)
    )
      push(
        "type",
        `${base}.site`,
        `the ${effector} is also in plants or hands: declare it once`,
        site,
      );
  }

  if (sites.length)
    for (const [name, frame] of Object.entries(contacts.sockets ?? {})) {
      if (!frame) continue;
      if (!target.bones.some(({ bone }) => bone === frame.bone))
        push(
          "type",
          "$input.contacts.sockets." + name + ".bone",
          "The target does not carry this socket's bone.",
          frame.bone,
        );
      if (!Object.values(frame.point).every(Number.isFinite))
        push(
          "range",
          "$input.contacts.sockets." + name + ".point",
          "Supply a finite socket position.",
          frame.point,
        );
    }
}
