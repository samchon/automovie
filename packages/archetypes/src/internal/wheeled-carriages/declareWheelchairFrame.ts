import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IWheelchairFittings } from "./IWheelchairFittings";
import { WHEELCHAIR_ARM_STATIONS } from "./WHEELCHAIR_ARM_STATIONS";
import { WHEELCHAIR_SIDES } from "./WHEELCHAIR_SIDES";
import { measureWheelchair } from "./measureWheelchair";

/**
 * Two tubular side frames, each of two rails between a rear post and a front one,
 * with a folding cross between them. A cane goes on from each rear post up the
 * back's slope to a push handle, and a hanger from each front post down to its
 * footplate.
 *
 * @param at The chair's shared places.
 * @param mounted Whether the armrests stand on posts of their own that lift off.
 */
export function declareWheelchairFrame(
  at: ReturnType<typeof measureWheelchair>,
  mounted: boolean,
): IWheelchairFittings["parts"] {
  const tube: Bind<number> = scaled(0.5, quantity<Dimension>("frameTube"));
  const grip: Bind<number> = scaled(0.5, quantity<Dimension>("gripDiameter"));
  const cross: Bind<number> = scaled(0.5, quantity<Dimension>("hangerTube"));
  const seatDepth = quantity<Dimension>("seatDepth");
  const arm: Bind<number> = sum(
    quantity<Dimension>("seatHeight"),
    quantity<Dimension>("armHeight"),
  );
  // The upper rails run under the seat, their middle this far below its slope.
  const below: Bind<number> = sum(quantity<Dimension>("seatThickness"), tube);
  const steel = {
    color: "frame",
    density: MATERIAL_DENSITIES.steel,
    hollow: quantity<Dimension>("frameWall"),
  };
  const point = (x: Bind<number>, y: Bind<number>, z: Bind<number>) => ({
    part: null,
    offset: { x, y, z },
  });
  // Straight up from a place to the upper rails' slope.
  const rail = (
    from: Bind<IAutoMovieModelAnchor>,
  ): Bind<IAutoMovieModelAnchor> => ({
    part: null,
    cast: { from, stop: { plane: at.seatAt("front", below) } },
  });
  return declareBars<Dimension>([
    ...WHEELCHAIR_SIDES.flatMap(({ side, sign, outer }): Bind<IBarRow>[] => {
      const x: Bind<number> = scaled(sign, at.frame);
      const foot: Bind<IAutoMovieModelAnchor> = {
        part: "back",
        align: { y: "min" },
        axes: "model",
        offset: { x },
      };
      return [
        {
          // The rear post, down to the lower rail or a small wheel's axle.
          id: `post-${side}-rear`,
          radius: tube,
          from: point(
            x,
            { operator: "min", left: difference(at.lower, tube), right: difference(at.wheel, tube) },
            0,
          ),
          to: foot,
          ...steel,
        },
        {
          // Up the back's slope to the stated height.
          id: `frame-${side}`,
          radius: tube,
          from: foot,
          to: {
            part: null,
            cast: {
              from: { part: "back", align: { y: "min" } },
              stop: {
                plane: {
                  part: null,
                  offset: { y: difference(quantity<Dimension>("height"), grip) },
                },
              },
            },
            axes: "model",
            offset: { x },
          },
          ...steel,
        },
        {
          id: `handle-${side}`,
          radius: grip,
          from: { part: `frame-${side}`, align: { y: "max" }, axes: "model" },
          to: {
            part: `frame-${side}`,
            align: { y: "max" },
            axes: "model",
            offset: { z: scaled(-1, quantity<Dimension>("gripLength")) },
          },
          // A sleeve over the cane's bent end.
          ...steel,
          color: "rubber",
          surface: "rubber",
        },
        {
          // From the casters' head up under the seat.
          id: `post-${side}-front`,
          radius: tube,
          from: point(x, at.under, at.pin),
          to: rail(point(x, at.under, at.pin)),
          ...steel,
        },
        {
          id: `rail-${side}-upper`,
          radius: tube,
          from: at.seatAt("rear", below, x),
          to: at.seatAt("front", below, x),
          ...steel,
        },
        {
          id: `rail-${side}-lower`,
          radius: tube,
          from: point(x, at.lower, 0),
          to: point(x, at.lower, at.pin),
          ...steel,
        },
        {
          // Through the wheel's hub, whose outer end it is flush with.
          id: `axle-${side}`,
          radius: scaled(0.5, quantity<Dimension>("axleDiameter")),
          from: point(x, at.wheel, 0),
          to: point(
            scaled(sign, sum(at.tyre, scaled(0.5, quantity<Dimension>("hubLength")))),
            at.wheel,
            0,
          ),
          color: "axle",
          density: MATERIAL_DENSITIES.steel,
        },
        {
          // One leg of the folding cross, behind the other by its own thickness.
          id: `brace-${side}`,
          radius: cross,
          from: point(x, at.lower, sum(scaled(0.5, at.pin), scaled(sign, cross))),
          to: rail(point(scaled(-1, x), at.lower, sum(scaled(0.5, at.pin), scaled(sign, cross)))),
          ...steel,
        },
        {
          id: `arm-${side}`,
          radius: scaled(0.5, quantity<Dimension>("armThickness")),
          from: point(scaled(sign, at.halfSeat), arm, 0),
          to: point(scaled(sign, at.halfSeat), arm, seatDepth),
          color: "rubber",
          density: MATERIAL_DENSITIES.foamRubber,
        },
        ...(mounted
          ? []
          : WHEELCHAIR_ARM_STATIONS.map(({ name, along }): Bind<IBarRow> => {
              const z: Bind<number> = {
                operator: "*",
                left: quantity<Dimension>(along),
                right: seatDepth,
              };
              return {
                // Fixed to the upper rail, up beside the seat to the armrest.
                id: `arm-post-${side}-${name}`,
                radius: cross,
                from: rail(point(scaled(sign, at.halfSeat), at.under, z)),
                to: point(scaled(sign, at.halfSeat), arm, z),
                ...steel,
              };
            })),
        {
          id: `hanger-${side}`,
          radius: cross,
          from: at.seatAt("front", below, x),
          to: { part: `footplate-${side}`, align: { x: outer } },
          ...steel,
        },
      ];
    }),
  ]);
}
type Dimension = AutoMovieArchetypeWheelchair.Dimension;

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;
