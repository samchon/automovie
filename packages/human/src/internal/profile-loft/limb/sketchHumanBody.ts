import {
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { noteHumanGirths } from "../noteHumanGirths";
import { HUMAN_ANKLE_REACH } from "./HUMAN_ANKLE_REACH";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { fitHumanHip } from "./fitHumanHip";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";
import { layHumanTrunkBesideLimbs } from "./layHumanTrunkBesideLimbs";
import { leanHumanLimb } from "./leanHumanLimb";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
import { placeHumanSketches } from "./placeHumanSketches";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { sinkHumanLimb } from "./sinkHumanLimb";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";
import { tapeHumanHip } from "./tapeHumanHip";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;

/** Finest cell of the body's skin in millimetres. */
const DETAIL: number = 5.6;

/** Two sketches lie this far apart at most, in millimetres. The narrowest muscle spans two steps. */
const STEP: number = 13;

/** Points of half a sketch of the trunk, from the back to the front. */
const HALF: number = 37;

/** Directions of the points of a limb's sketch, in degrees. */
const ROUND: readonly number[] = Array.from(
  { length: 42 },
  (_, i) => 360 * i / 42,
);
/** The knuckles and the pads of the palm are narrower than any muscle. Its sketches lie this far apart at most, in millimetres. */
const PALM_STEP: number = 4.5;
/** The palm's end closes in a point this share of its bone after the last sketch. */
const CLOSE: number = 0.004;

/** The point that closes an end lies this share of the end's radius beyond it. */
const DOME: number = 0.35;

/** Bones on each side of the hip's tape, along the trunk and along the leg, whose sketches it can cross. */
const BESIDE: readonly [trunk: number, leg: number] = [0.2, 0.3];

/** The front axis of the trunk and of every limb starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

/**
 * Draw the trunk, an arm with its hand and a leg with its foot of one person from
 * the girths, and join them and the head.
 *
 * A limb and the trunk are one skin in the band between them. It passes from
 * the trunk's skin to the limb's, so neither a groove nor an edge shows. Past
 * the band each of the two dives under the other.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward. `leftShoulder` is the clavicle's joint with the breastbone.
 * @param head The head on the person.
 * @param notes Takes what the body does not reach.
 * @returns All parts by name. The root of the head lies on the trunk's skin.
 */
export function sketchHumanBody(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>,
  head: ISketch, notes: IAutoMovieConstructionDiagnostic[] = [],
): Readonly<Record<string, IHumanSkinSketch>> {
  const at = (names: readonly string[]): AutoMovieVector3Tuple[] => names.map(
    (name) => {
      const joint: AutoMovieVector3Tuple | undefined = joints[name];
      if (!joint) throw new RangeError(`Missing joint: ${name}`);
      return joint;
    },
  );
  const [root, atlas]: AutoMovieVector3Tuple[] = at(["neck", "atlas"]);
  const middle: AutoMovieVector3Tuple = placeHumanNeckMiddle(root!, atlas!);
  const layHip = (
    hipCircumference: number,
    told?: IAutoMovieConstructionDiagnostic[],
  ): readonly [trunk: IHumanLimbTube, leg: IHumanLimbTube] => {
    const own: typeof body = { ...body, hipCircumference };
    return [
      prepareHumanLimbTube(
        HUMAN_TRUNK_FORM,
        [...at(["hips", "spine", "chest", "neck"]), middle],
        AHEAD,
        own,
        told && noteHumanGirths(told, "trunk"),
      ),
      prepareHumanLimbTube(
        HUMAN_LEG_FORM,
        at(["leftUpperLeg", "leftLowerLeg", "leftFoot"]),
        AHEAD,
        own,
        told && noteHumanGirths(told, "leg"),
      ),
    ];
  };
  const { place: seat } = HUMAN_TRUNK_FORM.swellings.buttock!;
  const [trunk, leg]: readonly [IHumanLimbTube, IHumanLimbTube] = layHip(
    fitHumanHip(
      body.hipCircumference,
      (girth) => {
        const [bare, thigh] = layHip(girth);
        return tapeHumanHip(bare.frame(seat).origin[1], [
          drawTrunk(bare, [thigh], [seat - BESIDE[0], seat + BESIDE[0]]).rows,
          drawLimb(thigh, bare, ROUND, [thigh.reach.from, thigh.reach.from + BESIDE[1]]).rows,
        ]);
      },
      (drawn) =>
        noteHumanGirths(notes, "trunk")(seat, body.hipCircumference, drawn),
    ),
    notes,
  );
  const arm: IHumanLimbTube = prepareHumanLimbTube(
    HUMAN_ARM_FORM,
    at(["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"]),
    AHEAD,
    body,
    noteHumanGirths(notes, "arm"),
  );
  const { palm, digits } = sketchHumanHand(joints, body, notes);
  const ankle: IHumanLimbTube = {
    ...leg,
    reach: HUMAN_ANKLE_REACH,
    girdle: body.ankleCircumference / (2 * Math.PI),
  };
  const { sole, parts } = sketchHumanFoot(joints, body, ankle, notes);
  const neck: number = body.neckCircumference / (2 * Math.PI);
  return {
    trunk: drawTrunk(trunk, [arm, leg]),
    arm: { ...drawArm(arm, trunk, palm), half: arm.girdle },
    leg: { ...drawLeg(leg, trunk, ankle, sole), half: leg.girdle },
    head: { ...seatHead(head, trunk, neck), half: neck },
    ...digits,
    ...parts,
  };
}

/** @param range Places between which the trunk is drawn. Without it the whole trunk is. */
function drawTrunk(
  trunk: IHumanLimbTube,
  limbs: readonly IHumanLimbTube[],
  range?: readonly [number, number],
): ISketch {
  const turns: number[] = Array.from(
    { length: HALF },
    (_, i) => -90 + 180 * i / (HALF - 1),
  );
  const rows: AutoMovieVector3Tuple[][] = placeHumanSketches(trunk, turns, STEP, range).map(
    (place) => {
      const half: AutoMovieVector3Tuple[] = turns.map((turn, i) => {
        const { out } = trunk.bearing(trunk.at(place, turn), place);
        const [x, y, z] = V.add(
          layHumanTrunkBesideLimbs(trunk, limbs, place, turn),
          V.scale(out, -sinkHumanLimb(trunk, place, turn)),
        );
        return [i === 0 || i === HALF - 1 ? 0 : x, y, z];
      });
      return [
        ...half,
        ...half.slice(1, -1).reverse().map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z]),
      ];
    },
  );
  return {
    detail: DETAIL,
    rows,
    start: dome(rows[0]!, rows[1]!),
    end: dome(rows.at(-1)!, rows.at(-2)!),
  };
}

/** Draw the arm, whose sketches go on into those of the palm. */
function drawArm(
  arm: IHumanLimbTube,
  trunk: IHumanLimbTube,
  palm: IHumanLimbTube,
): ISketch {
  const { from, to } = palm.reach;
  const rest: AutoMovieVector3Tuple[][] = placeHumanSketches(palm, ROUND, PALM_STEP, [from, to - CLOSE])
    .map((place) => ROUND.map((turn) => palm.at(place, turn)));
  // The points go on in the directions of the first sketch of the palm.
  const { corners, rows, start } = drawLimb(
    arm,
    trunk,
    rest[0]!.map(
      (point) => arm.bearing(point, arm.placeOf(point) ?? arm.reach.to).direction,
    ),
  );
  return {
    detail: DETAIL,
    corners,
    start,
    rows: [...rows, ...rest],
    end: meanOf(ROUND.map((turn) => palm.at(to, turn))),
  };
}

/**
 * @param turns Directions of the points of each sketch, in degrees.
 * @param range Places between which the limb is drawn. Without it the whole limb is.
 */
function drawLimb(
  limb: IHumanLimbTube, trunk: IHumanLimbTube, turns: readonly number[], range?: readonly [number, number],
): ISketch {
  const rows: AutoMovieVector3Tuple[][] = placeHumanSketches(limb, turns, STEP, range)
    .map((place) => turns.map((turn) => layHumanLimbOnTrunk(limb, trunk, place, turn)));
  return {
    detail: DETAIL,
    rows,
    start: dome(rows[0]!, rows[1]!),
    end: dome(rows.at(-1)!, rows.at(-2)!),
  };
}

/** Draw the leg from the trunk to the foot. Its two bands lie a whole thigh and shank apart. */
function drawLeg(
  leg: IHumanLimbTube,
  trunk: IHumanLimbTube,
  ankle: IHumanLimbTube,
  sole: IHumanLimbTube,
): ISketch {
  const rows: AutoMovieVector3Tuple[][] = placeHumanSketches(leg, ROUND, STEP).map((
    place,
  ) => ROUND.map((
    turn,
  ) =>
    (place < ankle.reach.from ? layHumanLimbOnTrunk(leg, trunk, place, turn) : layHumanLimbOnTrunk(ankle, sole, place, turn))));
  return {
    detail: DETAIL,
    rows,
    start: dome(rows[0]!, rows[1]!),
    end: dome(rows.at(-1)!, rows.at(-2)!),
  };
}

/** The head's root passes into the trunk's skin. Places count along the trunk. */
function seatHead(
  head: ISketch,
  trunk: IHumanLimbTube,
  girdle: number,
): ISketch {
  const seat: Pick<IHumanLimbTube, "reach" | "girdle"> = {
    reach: HUMAN_HEAD_REACH,
    girdle,
  };
  return {
    ...head,
    rows: head.rows.map((row) =>
      row.map((point) => {
        const place: number | null = trunk.placeOf(point);
        if (place === null || place >= HUMAN_HEAD_REACH.to) return point;
        const { direction, out } = trunk.bearing(point, place);
        return V.add(
          point,
          V.scale(
            out,
            leanHumanLimb(seat, place, -trunk.over(point, place), 1) - sinkHumanLimb(seat, place, direction),
          ),
        );
      }),
    ),
  };
}

/** Point that closes the end of a loft beyond its last row. */
function dome(
  row: readonly AutoMovieVector3Tuple[],
  before: readonly AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  const middle: AutoMovieVector3Tuple = meanOf(row);
  const size: number = row.reduce((sum, point) => sum + V.norm(V.sub(point, middle)), 0) /
    row.length;
  return V.add(
    middle,
    V.scale(V.unit(V.sub(middle, meanOf(before))) ?? [0, 0, 0], DOME * size),
  );
}

function meanOf(
  points: readonly AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  return V.scale(
    points.reduce<AutoMovieVector3Tuple>(
      (sum, point) => V.add(sum, point),
      [0, 0, 0],
    ),
    1 / points.length,
  );
}
