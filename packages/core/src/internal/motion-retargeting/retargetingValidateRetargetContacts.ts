import type {
  IAutoMoviePlantChain,
  IAutoMovieRetargetContactProps,
  IAutoMovieRetargetHandContact,
  IAutoMovieRetargetSiteContact,
  IAutoMovieViolationAppendRangeSink,
} from "@automovie/interface";

import { contactSiteChain } from "./contactSiteChain";

/**
 * Append field-located errors for an enabled retarget contact policy before
 * source FK or IK. Disabled contact preservation ignores its unused numeric
 * policy; ground callback results are validated only when sampled.
 */
export function retargetingValidateRetargetContacts(
  contacts: IAutoMovieRetargetContactProps | undefined,
  duration: number,
  collector: IAutoMovieViolationAppendRangeSink,
): void {
  if (contacts === undefined || contacts.enabled === false) return;
  if (contacts.tolerance !== undefined)
    collector.range(
      "$input.contacts.tolerance",
      contacts.tolerance,
      0,
      Infinity,
      "contact tolerance",
    );
  if (contacts.plants === undefined && contacts.plantSpeed !== undefined &&
      !(Number.isFinite(contacts.plantSpeed) && contacts.plantSpeed >= 0))
    collector.push("range", "$input.contacts.plantSpeed", "plant speed must be finite and nonnegative", contacts.plantSpeed);
  if (contacts.plants !== undefined) {
    const released: Map<string, number> = new Map();
    for (const [index, plant] of contacts.plants.entries()) {
      const base: string = `$input.contacts.plants[${index}]`;
      const { foot, start, release } = plant;
      collector.range(`${base}.start`, start, 0, duration, "foot plant start");
      if (release !== undefined) {
        collector.range(
          `${base}.release`,
          release,
          0,
          duration,
          "foot release",
        );
        if (release <= start)
          collector.push("temporal", `${base}.release`, "release must follow the plant", release);
      }
      const previous: number = released.get(foot) ?? 0;
      if (start >= 0 && start < previous)
        collector.push("temporal", `${base}.start`, "start must follow the previous hold or coincide with its release", start);
      if (release === undefined || release > previous)
        released.set(foot, release ?? Infinity);
    }
  }
  if (contacts.sites !== undefined)
    validateSites(contacts, contacts.sites, duration, collector);
  (contacts.hands ?? []).forEach(
    (hand: IAutoMovieRetargetHandContact, index: number): void => {
      const base: string = `$input.contacts.hands[${index}]`;
      if (
        contacts.plants !== undefined && (hand.hand === "leftFoot" || hand.hand === "rightFoot")
      )
        collector.push("type", `${base}.hand`, "choose a hand distinct from the feet under the explicit plant policy", hand.hand);
      collector.range(
        `${base}.start`,
        hand.start,
        0,
        duration,
        "hand contact start",
      );
      collector.range(`${base}.end`, hand.end, 0, duration, "hand contact end");
      if (hand.end < hand.start)
        collector.push(
          "temporal",
          `${base}.end`,
          "hand contact end must be at or after start",
          hand.end,
        );
    },
  );
}

/** Check each contact point's window, budget, socket and limb. */
function validateSites(
  contacts: IAutoMovieRetargetContactProps,
  sites: readonly IAutoMovieRetargetSiteContact[],
  duration: number,
  collector: IAutoMovieViolationAppendRangeSink,
): void {
  if (
    contacts.sampleRate !== undefined &&
    !(contacts.sampleRate > 0 && Number.isFinite(contacts.sampleRate))
  )
    collector.push(
      "range",
      "$input.contacts.sampleRate",
      "give a positive number of frames per second",
      contacts.sampleRate,
    );
  const windows: [string, number, number][] = [];
  for (const [index, contact] of sites.entries()) {
    const base: string = `$input.contacts.sites[${index}]`;
    const { site, start, release, budget, turn }: IAutoMovieRetargetSiteContact =
      contact;
    const { effector }: IAutoMoviePlantChain = contactSiteChain(site);
    const end: number = release ?? duration;
    if (contacts.sockets?.[site] === undefined)
      collector.push(
        "type",
        `$input.contacts.sockets.${site}`,
        "give the target's socket for this contact point",
        null,
      );
    collector.range(`${base}.start`, start, 0, duration, "contact start");
    if (release !== undefined)
      collector.range(`${base}.release`, release, 0, duration, "contact release");
    if (end <= start)
      collector.push(
        "temporal",
        `${base}.release`,
        "the release must follow the start",
        end,
      );
    collector.range(`${base}.budget`, budget, 0, Infinity, "contact budget");
    if (turn !== undefined)
      collector.range(`${base}.turn`, turn, 0, 180, "contact turn");
    if (
      windows.some(
        ([limb, from, to]): boolean =>
          limb === effector && start < to && end > from,
      )
    )
      collector.push(
        "temporal",
        `${base}.start`,
        `the ${effector} already holds another contact at this time`,
        start,
      );
    windows.push([effector, start, end]);
    if (
      contacts.plants?.some(({ foot }): boolean => foot === effector) ||
      contacts.hands?.some(({ hand }): boolean => hand === effector)
    )
      collector.push(
        "type",
        `${base}.site`,
        `the ${effector} is also in plants or hands: declare it once`,
        site,
      );
  }
}
