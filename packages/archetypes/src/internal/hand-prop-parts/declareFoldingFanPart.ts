import type { IAutoMovieModelCoupling, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { MEASURE } from "../authored-measures/MEASURE";
import { HAND_FAN_BUILDS } from "../hand-fan/HAND_FAN_BUILDS";
import { HAND_FAN_DRESS } from "../hand-fan/HAND_FAN_DRESS";
import { fanBladeForm } from "../hand-fan/fanBladeForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { followingJoint } from "../part-templates/followingJoint";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { cutPiece } from "./cutPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times, sine } = MEASURE;

/** Density of a thin wooden blade whose lights are not in its solid, kg/m³. */
const PIERCED: number = 440;

/**
 * A brisé fan standing closed on the round feet of its blades, which are stacked on a rivet
 * along `+Z`. The last blade opens toward `-X`, and each one between follows by its share.
 */
export function declareFoldingFanPart(
  params: AutoMovieArchetypeHandFan.IFoldingPartParams,
  reference: (typeof AutoMovieArchetypeHandFan.REFERENCE)["folding"],
): IAutoMoviePartAssembly {
  const { ribs: usual, radius: far, ribWidth, leafWidth, thickness: thin, mass } = reference;
  const { size, kg } = ownSizes(
    { radius: far, ribWidth, leafWidth, thickness: thin, openAngle: reference.openAngle, mass },
    params,
    [params.ribs, params.stickLength, params.build],
  );
  const ribs: number = params.ribs ?? usual;
  const build = { ...HAND_FAN_BUILDS.folding, ...params.build };
  const { radius, thickness, openAngle } = size;
  const stick: Measure = params.stickLength ?? times(0.4, radius);
  const foot: Measure = times(0.5, size.ribWidth);
  const tip: Measure = times(0.5, size.leafWidth);
  const high: Measure = times(build.shoulder, radius);
  const last: number = ribs - 1;
  const wood = { matter: "wood", kgPerM3: PIERCED } as const;
  // The foot, the stick, the leaf that widens from it and its round tip.
  const area: Measure = plus(
    times(Math.PI / 2, times(foot, foot)),
    times(2, times(foot, stick)),
    times(plus(foot, tip), less(high, stick)),
    times(times(capOf(build.corner), 1 - build.shoulder), times(tip, radius)),
  );
  const moveOf = (index: number): string | undefined =>
    index === 0 ? undefined : index === last ? "spread" : `rib${index}`;
  const carried = (index: number): Pick<IObjectPart.IPlaced, "on"> => {
    const on: string | undefined = moveOf(index);
    return on !== undefined ? { on } : {};
  };

  const pieces: Record<string, IObjectPart.IPiece> = {
    rivet: rodPiece(times(build.rivet, foot), times(ribs + 1, thickness), {
      matter: "steel",
      at: [0, foot, times(last / 2, thickness)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const couplings: IAutoMovieModelCoupling[] = [];
  for (let index: number = 0; index < ribs; ++index) {
    const at: IObjectPart.Point = [0, foot, times(index, thickness)];
    pieces[`rib${index}`] = {
      ...cutPiece(
        [
          { center: { x: 0, y: 0 }, radii: { x: foot, y: foot }, from: 180, to: 360 },
          { x: foot, y: stick },
          { x: tip, y: high },
          {
            center: { x: 0, y: high },
            radii: { x: tip, y: times(1 - build.shoulder, radius) },
            from: build.corner,
            to: 180 - build.corner,
          },
          { x: times(-1, tip), y: high },
          { x: times(-1, foot), y: stick },
        ],
        thickness,
        area,
        { ...wood, ...carried(index), at },
      ),
      drawing: fanBladeForm({ radius, stick, foot, tip, thickness }, build),
    };
    const move: string | undefined = moveOf(index);
    if (move === undefined) continue;
    moves[move] = {
      type: "hinge",
      range: [0, times(index / last, openAngle)],
      at,
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      ...(index < last ? { drive: "follower" } : {}),
    };
    if (index < last) couplings.push(followingJoint(move, "spread", index / last));
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, HAND_FAN_DRESS),
    moves,
    sites: {
      // The free side of the first guard, which the others open away from.
      grip: {
        at: [foot, plus(foot, times(0.5, stick)), times(last / 2, thickness)],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_X,
        surface: { type: "span", length: stick, radius: times(ribs / 2, thickness) },
        matter: "wood",
      },
      tip: {
        at: [0, plus(foot, radius), times(last, thickness)],
        surface: { type: "span", length: foot, radius: times(0.5, thickness) },
        matter: "wood",
        on: "spread",
      },
      face: {
        ...carried(Math.floor(last / 2)),
        at: [0, plus(foot, times(0.5, plus(stick, radius))), times(last + 0.5, thickness)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: radius, depth: less(radius, stick) },
        matter: "wood",
      },
    },
    rig: { couplings },
  });
}

/**
 * What the round of a tip encloses over the shoulder, of its half width times its height: a
 * sector of the ellipse and the triangle on either side of it.
 */
function capOf(corner: number): Measure {
  const angle: number = (corner * Math.PI) / 180;
  return plus(Math.PI / 2 - angle, sine(corner));
}
