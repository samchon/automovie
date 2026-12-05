import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanFace } from "../../everyday/AutoMovieMotionHumanFace";

/**
 * Touch, cover or wipe the face, drink from a held vessel or raise a phone.
 *
 * `contact` marks arrival and `release` begins the return to the entry
 * pose. A phone presents its `screen` site to the ear on the holding side.
 * A held drink presents its rim to the mouth with the grip taken for that
 * use. The hand keeps the same grip through the return and beyond the act.
 * Without a prop the free hand mimes the same presentation.
 * Cuts to `stand`, `walk`, `gesture` or `putDown` open at `release`.
 *
 * The drink uses Alt Murphy et al. (2006), Table 2: 1.15 s to bring the
 * held glass forward, 1.71 s to drink and 1.77 s to bring it back. The
 * other timings are provisional. Skill and seed leave the cues fixed.
 *
 * @param context The occurrence with its face act and entry custody.
 * @returns The prepared act, with `contact` as its decisive event.
 * @throws {AutoMovieMotionHumanRefusal} `affordance` on `hand` for an
 *   occupied bare hand, or on `prop` for missing custody, site or use.
 *   `reach` for an incompatible region or infeasible reach. `parameter`
 *   for a negative dwell or a wipe with zero dwell.
 * @see https://doi.org/10.1186/1743-0003-3-18
 */
export function planHandToFace(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFace.IHandToFace>,
): IAutoMovieMotionHumanPrepared {
  const { contact, hand, hold }: AutoMovieMotionHumanFace.IHandToFace = context.params;
  const prop: string | undefined =
    "prop" in contact ? contact.prop : undefined;
  const side: AutoMovieHumanSide =
    prop === undefined
      ? AutoMovieMotionHumanEntry.free(context, {
          side: hand ?? "right",
          axis: "hand",
        })
      : AutoMovieMotionHumanEntry.held(context, {
          prop,
          ...(hand === undefined ? {} : { side: hand }),
          axis: "prop",
        });
  const region: AutoMovieHumanoidRegion =
    "region" in contact
      ? contact.region
      : contact.type === "drink"
        ? "mouth"
        : EARS[side];
  const timing: ITiming = TIMING[contact.type];
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "contact" | "release" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: timing.approach, fixed: true, event: false },
      {
        name: "contact",
        length: hold ?? timing.hold,
        fixed: true,
        event: false,
      },
      { name: "release", length: timing.back, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    family: "handToFace",
    decisive: "contact",
    interrupts: RELEASE_CUTS,
    overlay: true,
    parts: [
      AutoMovieMotionHumanReach.face(context, {
        phases,
        start: "contact",
        end: "release",
        side,
        region,
        contact: contact.type,
        ...(prop === undefined ? {} : { prop }),
      }),
    ],
  });
}

/** Approach, contact and return lengths in seconds. */
interface ITiming {
  approach: number;
  hold: number;
  back: number;
}

const TIMING: Readonly<
  Record<AutoMovieMotionHumanFace.IHandToFace["contact"]["type"], ITiming>
> = {
  touch: { approach: 0.625, hold: 1, back: 0.5 },
  cover: { approach: 0.625, hold: 1.2, back: 0.5 },
  wipe: { approach: 0.625, hold: 0.6, back: 0.5 },
  drink: { approach: 1.15, hold: 1.71, back: 1.77 },
  phone: { approach: 1, hold: 3, back: 1 },
};

const EARS: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>> = {
  left: "earLeft",
  right: "earRight",
};

const RELEASE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: "release", end: 1 }, blend: "smooth" },
      { target: "walk", window: { start: "release", end: 1 }, blend: "smooth" },
      {
        target: "gesture",
        window: { start: "release", end: 1 },
        blend: "smooth",
      },
      {
        target: "putDown",
        window: { start: "release", end: 1 },
        blend: "smooth",
      },
    ],
  });
