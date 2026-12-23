import {
  AutoMovieArchetypeCleaning,
  AutoMovieArchetypeCloth,
  AutoMovieArchetypeComb,
  AutoMovieArchetypeCompactMirror,
  AutoMovieArchetypeMakeupItem,
  AutoMovieArchetypeMirror,
  AutoMovieArchetypeShavingRazor,
  AutoMovieArchetypeShower,
  AutoMovieArchetypeTable,
  AutoMovieArchetypeToothbrush,
  AutoMovieArchetypeWashbasin,
} from "@automovie/archetypes";
import type {
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanGroomingTasks as Tasks } from "../../../templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks";
import { SOFT_SOLVER } from "../internal/SOFT_SOLVER";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, at, fixture, inHand, siteOf, world } = socialActCase;

const LOCATION = here();
const TIMING = { approach: 0.7, withdraw: 0.6 } as const;
const GLASS = siteOf("mirror", "face");
/** A forearm ahead of the eyes, a held glass's `+Y` toward them. */
const VIEW = world(0.05, 1.5, 0.36, -90, { x: 1, y: 0, z: 0 });

/** Washing, shaving, hair and make-up, each at its stated tool and place. */
export function groomingTasksFeatures(): readonly IMotionFeatureCase[] {
  return [
    one("grooming-brush-teeth", () => Tasks.brushTeeth({
      ...TIMING, toothbrush: "brush", tip: "face", hand: "right",
      quadrants: [
        Tasks.BRUSHING.quadrants.left, Tasks.BRUSHING.quadrants.front, Tasks.BRUSHING.quadrants.right,
      ],
      strokes: Tasks.BRUSHING.strokes, travelSeconds: 0.25, jawOpen: Tasks.BRUSHING.jawOpen,
      rinseAndSpit: { washbasin: "basin", leanSeconds: 0.8, riseSeconds: 0.8, aboveMetres: 0.15 },
    }), ["quadrant0", "quadrant2", "brushed", "spat"], () => [
      inHand("brush", AutoMovieArchetypeToothbrush.create({
        location: LOCATION, length: 0.185, width: 0.011, mass: 0.021, headLength: 0.028, headHeight: 0.017,
      }), "right", "grip"),
      basin(),
    ]),
    one("grooming-wash-hands", () => Tasks.washFaceAndHands({
      ...TIMING, ...WASHING, mode: "hands", leanDegrees: Tasks.WASH_LEANS.hands,
      lever: { at: siteOf("basin", "tap"), openSeconds: 0.4, closeSeconds: 0.4 },
    }), ["opened", "lather", "closed"], () => [basin()]),
    one("grooming-wash-face", () => Tasks.washFaceAndHands({
      ...TIMING, ...WASHING, mode: "face", splashSeconds: 0.5, leanDegrees: Tasks.WASH_LEANS.face,
    }), ["wet", "lather", "rinsed"], () => [basin()]),
    one("grooming-towel-hair", () => Tasks.towelDry({
      ...TIMING, towel: "towel",
      grasp: {
        left: { particle: 0, at: world(TOWEL.width / 2, TOWEL.height, TOWEL.near) },
        right: { particle: 2, at: world(-TOWEL.width / 2, TOWEL.height, TOWEL.near) },
      },
      ends: [
        { left: world(0.22, 1.72, 0.04), right: world(-0.14, 1.66, 0.04) },
        { left: world(0.14, 1.66, 0.04), right: world(-0.22, 1.72, 0.04) },
      ],
      draws: 5, drawSeconds: 0.5, raiseSeconds: 0.9, lowerSeconds: 0.9,
    }), ["drying", "relax"], () => [towel(), towelTable()]),
    one("grooming-comb", () => Tasks.combOrBrushHair({
      ...TIMING, prop: "comb", site: "face", hand: "right", path: "topBack",
      strokes: { count: 4, seconds: 3.2 }, steadyWithOtherHand: true, mirror: GLASS,
    }), ["combing", "relax"], () => [
      inHand("comb", AutoMovieArchetypeComb.create({
        location: LOCATION, length: 0.133, width: 0.026, thickness: 0.0035, mass: 0.015,
      }), "right", "grip"),
      mirror(),
    ]),
    one("grooming-shave", () => Tasks.shaveFace({
      ...TIMING, razor: "razor", blade: "face", hand: "right",
      zones: ["cheekRight", "chin", "upperLip"], mirror: GLASS,
      strokes: { count: 3, seconds: 1.8 }, strokeMetres: 0.04, travelSeconds: 0.5,
      rinse: { washbasin: "basin", seconds: 0.8 },
    }), ["zone0", "rinse0", "zone1", "zone2"], () => [
      inHand("razor", AutoMovieArchetypeShavingRazor.create({
        location: LOCATION, model: "gilletteMach3",
        width: 0.014, headWidth: 0.04, headHeight: 0.0224, headLength: 0.015,
      }), "right", "grip"),
      basin(), mirror(),
    ]),
    one("grooming-makeup", () => Tasks.applyMakeup({
      ...TIMING, kind: "brushPowder", applicator: "brush", tip: "tip", hand: "right",
      compact: "compact", mirror: "mirrorFace", view: VIEW, targetSide: "right",
      strokes: { count: 5, seconds: 2.5 }, strokeMetres: 0.03,
    }), ["applying", "relax"], () => [
      inHand("brush", AutoMovieArchetypeMakeupItem.create({
        location: LOCATION, kind: "makeupBrush", ...AutoMovieArchetypeMakeupItem.REFERENCE.makeupBrush,
      }), "right", "grip"),
      inHand("compact", AutoMovieArchetypeMakeupItem.create({
        location: LOCATION, kind: "compactMirror", ...AutoMovieArchetypeMakeupItem.REFERENCE.compactMirror,
      }), "left", "grip", { lid: LID_OPEN }),
    ]),
    one("grooming-compact-mirror", () => Tasks.checkCompactMirror({
      ...TIMING, compact: "compact", mirror: "face", hand: "left", view: VIEW, holdSeconds: 1.5,
    }), ["applying", "relax"], () => [
      inHand("compact", AutoMovieArchetypeCompactMirror.create({
        location: LOCATION, kind: "clamshellCompact",
        ...AutoMovieArchetypeCompactMirror.REFERENCE.clamshellCompact,
      }), "left", "baseGrip", { lidHinge: LID_OPEN }),
    ]),
    one("grooming-shower-operatecontrol", () => Tasks.showerWash({
      ...TIMING, stage: "operateControl", shower: "shower", control: "control", hand: "right", seconds: 4,
    }), ["working", "relax"], () => [shower()]),
    one("grooming-shower-shampoohair", () => Tasks.showerWash({
      ...TIMING, stage: "shampooHair", strokes: { count: 4, seconds: 4 },
    }), ["working", "relax"], () => [shower()]),
    one("grooming-shower-washbody", () => Tasks.showerWash({
      ...TIMING, stage: "washBody", sponge: { prop: "sponge", site: "face" }, hand: "right",
      regions: Tasks.WASH_REGIONS, secondsPerRegion: 1, travelSeconds: 0.5,
    }), ["wash0", "relax"], () => [
      shower(),
      inHand("sponge", AutoMovieArchetypeCleaning.create({
        location: LOCATION, kind: "sponge", mass: 0.02,
      }, 1), "right", "grip"),
    ]),
    one("grooming-shower-rinseface", () => Tasks.showerWash({
      ...TIMING, stage: "rinseFace", seconds: 4, tipDegrees: 15,
    }), ["working", "relax"], () => [shower()]),
  ];
}

/** Degrees either compact's lid stands open, its hinge's whole travel. */
const LID_OPEN: number = 150;

/** Hands held palm up below the spout, side by side, the water on the fingers. */
const WASHING = {
  washbasin: "basin",
  palms: { left: underSpout(0.05), right: underSpout(-0.05) },
  hand: "right", strokes: { count: 4, seconds: 2 }, strokeMetres: 0.05,
  wetSeconds: 0.8, rinseSeconds: 0.8, travelSeconds: 0.5,
} as const;

/** A hand towel as it lies on the table: its size, height and near edge, metres. */
const TOWEL = { width: 0.5, length: 0.7, thickness: 0.0045, height: 0.752, near: 0.3 } as const;

/** A level place this far to the performer's left, below the spout and before it. */
function underSpout(left: number): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional", of: siteOf("basin", "spout"), axes: "world",
    x: { metres: left }, y: { metres: -0.06 }, z: { metres: -0.06 },
  };
}

function basin():IAutoMovieMotionPerformance.IProp {
  return fixture("basin", AutoMovieArchetypeWashbasin.create({
    location: LOCATION, mass: 16, rim: 0.865, floorThickness: 0.015, tapDiameter: 0.04, spoutDiameter: 0.02,
    leverWidth: 0.015, leverHeight: 0.012, leverDepth: 0.09,
  }, 1), at(0, 0, 0.74, 180));
}

function mirror(): IAutoMovieMotionPerformance.IProp {
  return fixture("mirror", AutoMovieArchetypeMirror.create({
    location: LOCATION, kind: "wall", size: "24x36", bottom: 1.016, mass: 9,
  }, 1), at(0, 0, 0.74, 180));
}

/** The valve wall stands ahead of the bather and the tray is set flush with the floor. */
function shower(): IAutoMovieMotionPerformance.IProp {
  return fixture("shower", AutoMovieArchetypeShower.create({
    location: LOCATION, threshold: 0.013, wallHeight: 2, wall: 0.05, seatThickness: 0.03,
    seatGap: 0.075, mass: 85, valveRadius: 0.03, valveProjection: 0.04,
    sprayHeight: 1.9, sprayReach: 0.15, headRadius: 0.06, headThickness: 0.03,
    armRadius: 0.01, drainRadius: 0.05, drainRise: 0.002,
  }, 1), at(-0.5, -0.013, 0, 90));
}

function towelTable(): IAutoMovieMotionPerformance.IProp {
  return fixture("towelTable", AutoMovieArchetypeTable.create({
    location: LOCATION, kind: "dining", height: 0.75, length: 0.8, mass: 20,
  }, 1), at(0, 0, 0.66));
}

/** The towel lies flat, its near edge to the performer. */
function towel(): IAutoMovieMotionPerformance.IProp {
  const { width, length, thickness, height, near } = TOWEL;
  return AutoMovieMotionHumanObject.textile({
    id: "towel", location: LOCATION, frame: at(0, height, near + length / 2),
    subject: AutoMovieArchetypeCloth.create({
      location: LOCATION, id: "towel", model: "towel", width, length, thickness, arealMass: 0.55,
    }),
  }, {
    columns: 3, rows: 5, friction: 0.4, solver: SOFT_SOLVER,
    colliders: [{ kind: "plane", id: "table", normal: { x: 0, y: 1, z: 0 }, offset: 0.75 }],
  });
}

function one(
  name: string,
  play: () => IAutoMovieMotionHumanPlay,
  order: readonly string[],
  props: () => IAutoMovieMotionPerformance.IProp[],
): IMotionFeatureCase {
  return socialActCase({ name, performers: ONE, order, props: props(), tracks: [["a", "act", play]] });
}
