import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { HALF } from "../model-laws/HALF";
import { SUM } from "../model-laws/SUM";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_SADDLE_TREE_WIDTHS } from "./EQUINE_SADDLE_TREE_WIDTHS";
import { EQUINE_SIDE_SADDLE_HEAD } from "./EQUINE_SIDE_SADDLE_HEAD";
import { EQUINE_SIDE_SADDLE_SHORTER } from "./EQUINE_SIDE_SADDLE_SHORTER";
import { EQUINE_SIDE_SADDLE_WEIGHT } from "./EQUINE_SIDE_SADDLE_WEIGHT";
import { EQUINE_SIDE_SADDLE_WIDTH } from "./EQUINE_SIDE_SADDLE_WIDTH";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareEquineReins } from "./declareEquineReins";
import { declareEquineStirrup } from "./declareEquineStirrup";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineBeside } from "./placeEquineBeside";

/**
 * The side saddle: a flat seat, its two heads, one stirrup on the near side and
 * the reins.
 *
 * The fixed head rises at the front just left of the spine, and the right thigh
 * lies over it. The leaping head curves down and forward on the near side, and
 * the left thigh presses up under it. The seat is entered from the near side
 * behind the fixed head and reaches back to the spine.
 */
export function declareEquineSideSaddle(
  props: IEquineTackProps,
): IEquineTackForm[] {
  const { d } = props;
  const { near, rise } = EQUINE_SIDE_SADDLE_HEAD;
  const color = "#3a2a20";
  const half: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: EQUINE_SIDE_SADDLE_WIDTH,
  });
  const shorter = (a: number): number =>
    AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
      a,
      b: EQUINE_SIDE_SADDLE_SHORTER,
    });
  // The front edge of the seat's top, on the median plane.
  const front = { part: "saddle", align: { y: "max", z: "max" } } as const;
  const leaping = {
    from: { ...front, offset: { x: 0.1, y: -0.01, z: -0.16 } },
    to: { ...front, offset: { x: 0.17, y: -0.06, z: -0.08 } },
  };
  return [
    {
      parts: [
        {
          id: "saddle",
          color,
          mass: EQUINE_SIDE_SADDLE_WEIGHT,
          shape: {
            type: "box",
            width: EQUINE_SIDE_SADDLE_WIDTH,
            height: 0.04,
            depth: d.seatSize,
          },
        },
        ...declareBars([
          {
            id: "fixed-head",
            color,
            share: 0,
            radius: 0.025,
            from: { ...front, offset: { x: near, z: -0.06 } },
            to: { ...front, offset: { x: near, y: rise, z: -0.02 } },
          },
          { id: "leaping-head", color, share: 0, radius: 0.02, ...leaping },
        ]),
      ],
      connections: [
        {
          parent: placeEquineBack(),
          child: { part: "saddle", align: { y: "min" } },
        },
      ],
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: {
            part: "saddle",
            align: { x: "max", y: "max" },
            offset: { z: -0.06 },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
          },
          depth: AutoMovieCoreModelCompiler.derive(SUM, { a: half, b: 0.02 }),
          width: AutoMovieCoreModelCompiler.derive(HALF, { a: d.seatSize }),
          footrests: { left: "leftStirrup" },
        },
        {
          id: "fixedHead",
          kind: "bar",
          at: {
            part: "fixed-head",
            align: { y: "max" },
            axes: "model",
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          aperture: 0.05,
          length: 0.08,
        },
        {
          id: "leapingHead",
          kind: "bar",
          // Along the bar from its start to its end, the palm under it.
          at: {
            ...leaping.from,
            axes: "model",
            facing: { out: { x: 0, y: -1, z: 0 } },
          },
          to: leaping.to,
          aperture: 0.04,
        },
      ],
    },
    declareEquineStirrup({
      side: "left",
      // The bar is on the tree, over the barrel as the riding saddle's is, so
      // the leather lies on the flank of a narrow horse too.
      bar: (ahead) =>
        placeEquineBack({
          x: AutoMovieCoreModelCompiler.derive(HALF, {
            a: EQUINE_SADDLE_TREE_WIDTHS.twist,
          }),
          y: 0.02,
          z: ahead,
        }),
      tread: (ahead) =>
        placeEquineBeside(
          placeEquineBack({
            // The seat's 0.04 m top, down by the shortened drop.
            y: AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
              a: 0.04,
              b: shorter(d.stirrupDrop),
            }),
            z: ahead,
          }),
          1,
          0.03,
        ),
      ahead: -0.12,
      width: d.stirrupWidth,
      drop: shorter(d.stirrupDrop),
      leathers: [
        shorter(HORSE_BANDS.stirrupDrop.minimum),
        shorter(HORSE_BANDS.stirrupDrop.maximum),
      ],
      color,
    }),
    declareEquineReins(props),
  ];
}
