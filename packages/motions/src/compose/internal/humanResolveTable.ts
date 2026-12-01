import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanRangeLevel,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanResolve,
  IAutoMovieMotionHumanResolveBendPreset,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_RANGE_LEVELS } from "./HUMAN_RANGE_LEVELS";
import { HUMAN_RANGE_MOTIONS } from "./HUMAN_RANGE_MOTIONS";
import { humanRangeDegrees } from "./humanRangeDegrees";
import { humanRangeLimit } from "./humanRangeLimit";
import { HUMAN_TARGET_DEFAULTS } from "./HUMAN_TARGET_DEFAULTS";
import { HUMAN_TARGET_GRID_DISTANCES } from "./HUMAN_TARGET_GRID_DISTANCES";
import { HUMAN_TARGET_GRID_HEIGHTS } from "./HUMAN_TARGET_GRID_HEIGHTS";
import { HUMAN_TARGET_GRID_LATERALS } from "./HUMAN_TARGET_GRID_LATERALS";
import { humanTargetGridHeight } from "./humanTargetGridHeight";
import { placeHumanTargetGrid } from "./placeHumanTargetGrid";

/*
 * What an authoring spec is on a body: a place in shares and in metres, an
 * elbow preset in shares and in metres, an amount as a share and in degrees,
 * the inverse from metres to shares, and a table of every name across a set of
 * bodies.
 *
 * A law is written in names and shares, and a correction is asked for in
 * centimetres ("3 cm further forward"). This owner shows both sides, so an
 * author reads what a spec is on a body before a capture and turns a requested
 * distance into the nudge that states it. Metres are in the performer's floor
 * frame: the origin on the floor under the root, `x` to the performer's left,
 * `y` up, `z` forward.
 */

/*
 * A place on a body, in shares and in metres.
 * Parameter body: The body.
 * Parameter side: The acting hand.
 * Parameter place: The place, on any rung.
 * Returns: Both readings.
 * When the place is refused by
 * `placeHumanTargetGrid`.
 */
function placeHumanResolve(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  side: AutoMovieHumanSide,
  place: IAutoMovieMotionHumanTargetGrid.Place,
): IAutoMovieMotionHumanResolve.IPlace {
  const m = body.measure;
  const shares: IAutoMovieMotionHumanTarget.IDefault =
    placeHumanTargetGrid(body, side, place);
  return {
    shares,
    metres: {
      x: (shares.lateral ?? 0) * m.shoulderHalfWidth,
      y: shares.height * m.stature,
      z: shares.range * (m.upperArm + m.forearm),
    },
  };
}

/*
 * An elbow preset on a body, in shares and in metres.
 * Parameter body: The body.
 * Parameter preset: A named preset or the shares themselves.
 * Parameter out: Extra outward share of the upper arm; 0 by default.
 * Returns: Both readings.
 */
function humanResolveBend(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  preset: IAutoMovieMotionHumanResolve.BendPresetInput,
  out: number = 0,
): IAutoMovieMotionHumanResolve.IBend {
  const choice: IAutoMovieMotionHumanResolveBendPreset =
    readBendPreset(preset);
  const base: IAutoMovieMotionHumanBend.IShares =
    choice.type === "preset"
      ? AutoMovieMotionHumanBend.ARM[choice.name]
      : choice.shares;
  const shares: IAutoMovieMotionHumanBend.IShares = {
    ...base,
    out: base.out + out,
  };
  const length: number = body.measure.upperArm;
  return {
    shares,
    metres: {
      x: shares.out * length,
      y: shares.up * length,
      z: shares.forward * length,
    },
  };
}

/*
 * Every name on a set of bodies, as text: one row per whole place, height,
 * lateral, distance and elbow preset with one column per body, then one row
 * per joint motion with one column per level.
 * Parameter bodies: The bodies, in column order.
 * Returns: The table, lines joined by a line feed; lengths in metres to three
 * decimals, angles in degrees to two.
 */
export function humanResolveTable(
  bodies: readonly IAutoMovieMotionHumanResolve.IBody[],
): string {
  const lines: string[] = [];
  function row(
    label: string,
    cell: (body: Pick<IAutoMovieMotionHumanBody, "measure">) => string,
  ): void {
    lines.push(
      [
        label,
        ...bodies.map((b: IAutoMovieMotionHumanResolve.IBody): string =>
          cell(b.body),
        ),
      ].join("\t"),
    );
  }
  function f(value: number): string {
    return value.toFixed(3);
  }
  function point(v: IAutoMovieVector3): string {
    return `${f(v.x)},${f(v.y)},${f(v.z)}`;
  }
  lines.push(
    [
      "name",
      ...bodies.map(
        (b: IAutoMovieMotionHumanResolve.IBody): string => b.name,
      ),
    ].join("\t"),
  );
  for (const name of Object.keys(
    HUMAN_TARGET_DEFAULTS,
  ) as IAutoMovieMotionHumanTarget.Name[])
    row(`place ${name} (x,y,z m)`, (body): string =>
      point(placeHumanResolve(body, "left", name).metres),
    );
  for (const name of HUMAN_TARGET_GRID_HEIGHTS)
    row(`height ${name} (share / m)`, (body): string => {
      const share: number = humanTargetGridHeight(body, name);
      return `${f(share)} / ${f(share * body.measure.stature)}`;
    });
  for (const name of Object.keys(
    HUMAN_TARGET_GRID_LATERALS,
  ) as IAutoMovieMotionHumanTargetGrid.Lateral[])
    row(
      `lateral ${name} (share / m)`,
      (body): string =>
        `${f(HUMAN_TARGET_GRID_LATERALS[name])} / ${f(
          HUMAN_TARGET_GRID_LATERALS[name] *
            body.measure.shoulderHalfWidth,
        )}`,
    );
  for (const name of Object.keys(
    HUMAN_TARGET_GRID_DISTANCES,
  ) as IAutoMovieMotionHumanTargetGrid.Distance[])
    row(
      `distance ${name} (share / m)`,
      (body): string =>
        `${f(HUMAN_TARGET_GRID_DISTANCES[name])} / ${f(
          HUMAN_TARGET_GRID_DISTANCES[name] *
            (body.measure.upperArm + body.measure.forearm),
        )}`,
    );
  for (const name of Object.keys(
    AutoMovieMotionHumanBend.ARM,
  ) as IAutoMovieMotionHumanBend.Arm[])
    row(`bend ${name} (out,up,forward m)`, (body): string =>
      point(humanResolveBend(body, { type: "preset", name }).metres),
    );

  const levels: AutoMovieMotionHumanRangeLevel[] = Object.keys(
    HUMAN_RANGE_LEVELS,
  ) as AutoMovieMotionHumanRangeLevel[];
  lines.push("");
  lines.push(["level (degrees)", ...levels].join("\t"));
  for (const bone of BONES)
    for (const motion of HUMAN_RANGE_MOTIONS) {
      if (humanRangeLimit(bone, motion) === null) continue;
      lines.push(
        [
          `${bone} ${motion}`,
          ...levels.map((level: AutoMovieMotionHumanRangeLevel): string =>
            humanRangeDegrees(bone, motion, level).toFixed(2),
          ),
        ].join("\t"),
      );
    }
  return lines.join("\n");
}

/*
 * The tagged bend of an authored preset. A preset name is the named shorthand
 * and flat shares predate the tag; shares declare no tag, so the tag's
 * presence tells the tagged forms from them.
 */
function readBendPreset(
  input: IAutoMovieMotionHumanResolve.BendPresetInput,
): IAutoMovieMotionHumanResolveBendPreset {
  if (typeof input === "string") return { type: "preset", name: input };
  return "type" in input ? input : { type: "shares", shares: input };
}

/*
 * The joints the table lists: the trunk and the head, and the left limbs, which
 * the right mirror.
 */
const BONES: readonly AutoMovieHumanoidBone[] = [
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "leftShoulder",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "leftIndexProximal",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
];
