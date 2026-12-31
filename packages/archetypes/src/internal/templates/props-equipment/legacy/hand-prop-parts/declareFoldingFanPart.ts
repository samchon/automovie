import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../../../../templates/props/AutoMovieArchetypeHandFan";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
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

const { plus, less, times } = MEASURE;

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
  const ribs = params.ribs ?? usual;
  const build = { ...HAND_FAN_BUILDS.folding, ...params.build };
  const { radius, thickness, openAngle } = size;
  const stick: Measure = params.stickLength ?? times(0.4, radius);
  const foot: Measure = times(0.5, size.ribWidth);
  const tip: Measure = times(0.5, size.leafWidth);
  const high: Measure = times(build.shoulder, radius);
  const intervals = difference<never>(ribs, 1);
  const wood = { matter: "wood", kgPerM3: PIERCED } as const;
  const count = { name: "ribs", value: ribs, least: 2, reason: "Two guards open away from each other." };
  const pin = (length: number) => dressPieces({
    rivet: rodPiece(times(build.rivet, foot), times(sum<never>(length, 1), thickness), {
      matter: "steel",
      at: [0, foot, times(scaled<never>(0.5, difference<never>(length, 1)), thickness)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
  }, HAND_FAN_DRESS);
  const at = (index: Measure): IObjectPart.Point => [0, foot, times(index, thickness)];
  const blade = (index: Measure, on?: string): IObjectPart.IPiece => ({
    ...cutPiece(
      [
        { center: { x: 0, y: 0 }, radii: { x: foot, y: foot }, from: 180, to: 360 },
        { x: foot, y: stick },
        { x: tip, y: high },
        {
          center: { x: 0, y: high },
          radii: { x: tip, y: times(difference<never>(1, build.shoulder), radius) },
          from: build.corner,
          to: less(180, build.corner),
        },
        { x: times(-1, tip), y: high },
        { x: times(-1, foot), y: stick },
      ],
      thickness,
      { ...wood, ...(on && { on }), at: at(index) },
    ),
    drawing: fanBladeForm({ radius, stick, foot, tip, thickness }, build),
  });
  const face: IObjectPart.ISite = {
    at: [0, plus(foot, times(0.5, plus(stick, radius))), times(sum<never>(intervals, 0.5), thickness)],
    turn: OBJECT_TURNS.Y_TO_POS_Z,
    surface: { type: "rectangle", width: radius, depth: less(radius, stick) },
    matter: "wood",
  };
  const index = { dimension: "{inner}" } as const;
  const ratio = quotient<string>(index, intervals);
  const hinge = {
    type: "hinge",
    turn: OBJECT_TURNS.Y_TO_POS_Z,
  } as const;
  return declareObjectPart({
    kg,
    pieces: {},
    groups: [{
      index: "blade",
      count,
      empty: { pieces: pin(0) },
      atFirst: {
        pieces: {
          ...pin(ribs),
          rib0: blade(0),
          "rib{blade.last}": blade(intervals, "spread"),
        },
        moves: {
          spread: { ...hinge, at: at(intervals), range: [0, openAngle] },
        },
        groups: [{
          index: "inner",
          first: 1,
          extra: -2,
          count,
          empty: { sites: { face } },
          atFirst: { sites: { face: { ...face, on: "rib{blade.middle}" } } },
          each: {
            pieces: { "rib{inner}": blade(index, "rib{inner}") },
            moves: {
              "rib{inner}": {
                ...hinge, at: at(index), range: [0, times(ratio, openAngle)], drive: "follower",
              },
            },
            rig: { couplings: [followingJoint("rib{inner}", "spread", ratio)] },
          },
        }],
        sites: {
          // The free side of the first guard, which the others open away from.
          grip: {
            at: [foot, plus(foot, times(0.5, stick)), times(scaled<never>(0.5, intervals), thickness)],
            turn: OBJECT_TURNS.UPRIGHT_FACING_POS_X,
            surface: { type: "span", length: stick, radius: times(scaled<never>(0.5, ribs), thickness) },
            matter: "wood",
          },
          tip: {
            at: [0, plus(foot, radius), times(intervals, thickness)],
            surface: { type: "span", length: foot, radius: times(0.5, thickness) },
            matter: "wood",
            on: "spread",
          },
        },
      },
    }],
  });
}
