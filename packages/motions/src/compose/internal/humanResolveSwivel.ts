import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanBend, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanResolve, IAutoMovieMotionHumanTarget, IAutoMovieMotionHumanTargetGrid, IAutoMovieMotionHumanTargetGridGrid, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_TARGET_DEFAULTS } from "./HUMAN_TARGET_DEFAULTS";
import { prepareHumanTargetFallback } from "./humanTargetFallback";
import { placeHumanTargetGrid } from "./placeHumanTargetGrid";

/*
 * The solved elbow beside the `hang` preset on a set of bodies, as text: one
 * row per place with one column per body.
 *
 * Each body stands at rest heading +Z, and the left wrist is put on the place
 * with no hand rotation. A cell gives the angle from the preset's elbow to
 * the solved one about the line from the shoulder to the wrist, then the
 * strain of the solved elbow and the strain of the preset's. A place the arm
 * cannot reach reads `out of reach`.
 * Parameter bodies: The bodies, in column order.
 * Returns: The table, lines joined by a line feed; angles in whole degrees,
 * strains to three decimals.
 */
export function humanResolveSwivel(
  bodies: IAutoMovieMotionHumanResolve.ISwivelBodies,
): string {
  const places: readonly IRow[] = [
    ...(
      Object.keys(HUMAN_TARGET_DEFAULTS) as IAutoMovieMotionHumanTarget.Name[]
    ).map((name): IRow => ({ label: name, place: name })),
    ...SWIVEL_GRIDS.map(
      (grid): IRow => ({
        label: `${grid.height} ${grid.lateral} ${grid.distance}`,
        place: grid,
      }),
    ),
  ];
  function cell(
    body: IAutoMovieMotionHumanBody,
    place: IAutoMovieMotionHumanTargetGrid.Place,
  ): string {
    const posture = { root: { x: 0, y: 0, z: 0 }, yaw: 0 };
    const shoulder: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
    const props: IAutoMovieMotionHumanBend.ISolve = {
      body,
      posture,
      side: "left",
      point: prepareHumanTargetFallback(
        body,
        placeHumanTargetGrid(body, "left", place),
      )(posture).point,
    };
    const preset: IAutoMovieVector3 = AutoMovieMotionHumanBend.arm(
      body,
      posture,
      "left",
      "hang",
    );
    let solved: IAutoMovieVector3;
    try {
      solved = AutoMovieMotionHumanBend.solve(props);
    } catch (error) {
      // The solver refuses a wrist it cannot reach; anything else is a
      // defect and propagates.
      if (error instanceof AutoMovieMotionHumanRefusal) return "out of reach";
      throw error;
    }
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(props.point, shoulder),
    );
    const across: (p: IAutoMovieVector3) => IAutoMovieVector3 = prepareAcross(
      shoulder,
      axis,
    );
    const angle: number =
      (Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            AutoMovieEngineVector3.dot(across(solved), across(preset)),
          ),
        ),
      ) *
        180) /
      Math.PI;
    return `${angle.toFixed(0)} deg, ${AutoMovieMotionHumanBend.strain(
      props,
      solved,
    ).toFixed(
      3,
    )} / ${AutoMovieMotionHumanBend.strain(props, preset).toFixed(3)}`;
  }
  return [
    [
      "place (swivel from hang, strain solved / hang)",
      ...bodies.map((b) => b.name),
    ].join("\t"),
    ...places.map(({ label, place }: IRow): string =>
      [label, ...bodies.map((b): string => cell(b.body, place))].join("\t"),
    ),
  ].join("\n");
}

/*
 * A point's direction from the shoulder, across the line to the wrist.
 */
function prepareAcross(
  shoulder: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): (p: IAutoMovieVector3) => IAutoMovieVector3 {
  return (p: IAutoMovieVector3): IAutoMovieVector3 => {
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, shoulder);
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        v,
        AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(v, axis)),
      ),
    );
  };
}

/*
 * A row of the table: its label and its place.
 */
interface IRow {
  label: string;
  place: IAutoMovieMotionHumanTargetGrid.Place;
}

/*
 * The grid places the swivel table lists beside the named ones: the places of
 * `stopPalm`, `wave` and `raiseHand`, and a hand at the hip.
 */
const SWIVEL_GRIDS: readonly IAutoMovieMotionHumanTargetGridGrid[] = [
  { height: "shoulder", lateral: "inside", distance: "far" },
  { height: "eye", lateral: "outside", distance: "near" },
  { height: "overhead", lateral: "shoulder", distance: "close" },
  { height: "hip", lateral: "outside", distance: "close" },
];
