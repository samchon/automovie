import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_SADDLE_TREE_WIDTHS } from "./EQUINE_SADDLE_TREE_WIDTHS";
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
  d: IEquineTackProps<"sidesaddle">,
): IEquineTackForm[] {
  const { near, rise } = d;
  const color = "#3a2a20";
  const half: number = d.seatWidth / 2;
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
          mass: d.saddleMass,
          shape: {
            type: "box",
            width: d.seatWidth,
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
          parent: placeEquineBack(d.saddleBehind),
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
          depth: half + 0.02,
          width: d.seatSize / 2,
          footrests: { left: "leftStirrup" },
        },
        {
          id: "fixedHead",
          kind: "bar",
          symmetry: "round",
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
          symmetry: "round",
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
        placeEquineBack(d.saddleBehind, {
          x: EQUINE_SADDLE_TREE_WIDTHS.twist / 2,
          y: 0.02,
          z: ahead,
        }),
      tread: (ahead) =>
        placeEquineBeside(
          placeEquineBack(d.saddleBehind, {
            // The seat's 0.04 m top, down by the measured drop.
            y: 0.04 - d.stirrupDrop,
            z: ahead,
          }),
          1,
          0.03,
        ),
      ahead: -0.12,
      width: d.stirrupWidth,
      drop: d.stirrupDrop,
      letOut: d.letOut, takeUp: d.takeUp, swing: d.swing, segments: d.segments,
      color,
    }),
    declareEquineReins(d),
  ];
}
