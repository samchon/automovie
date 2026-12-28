import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanFingerGirths,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { matchHumanSides } from "../matchHumanSides";
import { nameHumanRightParts } from "../nameHumanRightParts";
import { reflectHumanJoints } from "../reflectHumanJoints";
import type { IHumanTrunk } from "./IHumanTrunk";
import { drawHumanArms } from "./drawHumanArms";
import { joinHumanShoulders } from "./joinHumanShoulders";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { selectHumanLimbs } from "./selectHumanLimbs";

/**
 * Draw the trunk, an arm with its hand and a leg with its foot of one person from
 * the girths, and join them and the head.
 *
 * The trunk, the arm and the leg are whole bodies that lie in each other. Each has
 * its own skin up to where it dives under the other, and their join rounds the
 * line where they cross. The hip is one section of both: at the seat the thighs are
 * the halves of the trunk, and below it the trunk is only the floor between them.
 *
 * Every limb is drawn as a left one. Where the joints of the right side are no
 * reflections of the left ones, or its fingers have other girths, its limbs are drawn once more in the mirror.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward. `leftShoulder` is the clavicle's joint with the breastbone.
 * @param trunk The trunk's form as `layHumanTrunk` lays it on the person.
 * @param head The head on the person.
 * @param notes Takes what the body does not reach.
 * @param fingers The girths that were taken of single fingers.
 * @param legMeasures Inseam and knee height supplied per leg. The body supplies any unstated measure.
 * @returns All parts by name, with a right limb that differs as `<name>.right`. The root of the head lies on the trunk's skin.
 */
export function sketchHumanBody(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: Parameters<typeof prepareHumanBodyDrawing>[0],
  trunk: IHumanTrunk, head: ISketch, notes: IAutoMovieConstructionDiagnostic[] = [], fingers: IAutoMovieHumanPair<IAutoMovieHumanFingerGirths> = {
    left: {},
    right: {},
  },
  forms?: Omit<IHumanSkinForms, "head" | "ear">,
  rightForms?: Omit<IHumanSkinForms, "head" | "ear">,
  readArms: drawHumanArms.Read = drawHumanArms,
  legMeasures?: IAutoMovieHumanExtremityDimensions["legs"],
): Readonly<Record<string, IHumanSkinSketch>> {
  const draw: ReturnType<typeof prepareHumanBodyDrawing> = prepareHumanBodyDrawing(
    body,
  );
  // Joints that match their reflection serve both sides.
  const reflected = reflectHumanJoints(joints);
  const independentFingers = !matchHumanSides(
    fingers.left,
    fingers.right,
    "authored",
  );
  // Two different tape heights can give the same rounded joint.
  // A missing height takes the body's value, then the other leg's.
  const levels = legMeasures && (["left", "right"] as const).map((key) => {
    const own = legMeasures[key];
    const other = legMeasures[key === "left" ? "right" : "left"];
    return {
      inseam: own.inseam ?? body.inseam ?? other.inseam,
      midpatellaHeight: own.midpatellaHeight ?? body.midpatellaHeight ?? other.midpatellaHeight,
    };
  });
  const independentLegs = levels && (levels[0]!.inseam !== levels[1]!.inseam ||
    levels[0]!.midpatellaHeight !== levels[1]!.midpatellaHeight);
  const mirror = reflected ??
    (rightForms || independentFingers || independentLegs ? joints : null);
  /** Each side with the notes on its limbs. */
  const sides = [joints, ...(mirror ? [mirror] : [])].map((own, index) => ({
    own,
    drawing: index ? (rightForms ?? forms) : forms,
  }));
  // An independent hand changes neither hip. A different foot does not
  // change the arm. Keep both named drawings and their findings in order.
  const separate = selectHumanLimbs(
    joints,
    reflected,
    independentFingers,
    forms,
    rightForms,
  );
  const first = [sides[0]!];
  const lower = independentLegs || separate.leg ? sides : first;
  const legNotes: IAutoMovieConstructionDiagnostic[][] = lower.map(() => []);
  const legs = lower.map(({ own, drawing }, side) =>
    draw.leg(trunk, own, legNotes[side]!, drawing, levels?.[side]),
  );
  const { hands, armNotes } = readArms(
    drawHumanArms.input(body, sides, separate, fingers, trunk.form.shoulder),
  );
  // The cached arm stays independent of the torso drawing.
  const joined = joinHumanShoulders(trunk, hands.map(({ arm: { rows, half } }, side) => ({ rows, half, joints: sides[side]!.own })), body);
  const seated = hands.map(({ arm }, side) => ({ ...arm, rows: joined.arms[side]! }));
  // A single drawing serves both sides, even when the part it carries has two.
  const onSide = <T>(parts: readonly T[], side: number): T => parts[parts.length === 1
    ? 0
    : side]!;
  const feet = (separate.foot ? sides : first).map(({ own, drawing }, side) =>
    draw.foot(onSide(legs, side), own, drawing),
  );
  const torso: IHumanSkinSketch = draw.torso(joined.trunk, legs[0], legs[1]);
  draw.shoulders(trunk, torso.rows, separate.arm ? joined.arms : joined.arms.slice(0, 1), notes);
  const limbs = sides.map((_, side) => {
    const hand = onSide(hands, side);
    const foot = onSide(feet, side);
    const told = [
      ...onSide(armNotes, side),
      ...onSide(legNotes, side),
      ...hand.told,
      ...foot.told,
    ];
    notes.push(
      ...told.map((note) => (side ? { ...note, node: `${note.node}.right` } : note)),
    );
    // A different knee tape needs its own leg, even on identical feet.
    const leg = side && legs.length > feet.length
      ? draw.joinFoot(legs[side]!, foot)
      : foot.leg;
    return { arm: onSide(seated, side), leg, ...hand.digits, ...foot.parts };
  });
  draw.back(torso, notes);
  return {
    trunk: torso,
    head: draw.head(trunk.tube, head),
    ...limbs[0],
    ...(limbs[1] && nameHumanRightParts(limbs[1])),
  };
}

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;
