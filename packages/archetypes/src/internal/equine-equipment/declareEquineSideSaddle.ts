import { declareBars } from "../vehicle-structures/declareBars";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareEquineReins } from "./declareEquineReins";
import { declareEquineStirrup } from "./declareEquineStirrup";
import { placeEquineBack } from "./placeEquineBack";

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
  const {
    thickness, fixed, fixedFrom, fixedTo, hold, leaping: bow, leapingFrom, leapingTo, spine, bar, barHeight,
  } = d.fit.side;
  const color = "#3a2a20";
  const half: number = d.seatWidth / 2;
  // The front edge of the seat's top, on the median plane.
  const front = { part: "saddle", align: { y: "max", z: "max" } } as const;
  const leaping = {
    from: { ...front, offset: leapingFrom },
    to: { ...front, offset: leapingTo },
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
            height: thickness,
            depth: d.seatSize,
          },
        },
        ...declareBars([
          {
            id: "fixed-head",
            color,
            share: 0,
            radius: fixed,
            from: { ...front, offset: { x: near, z: fixedFrom } },
            to: { ...front, offset: { x: near, y: rise, z: fixedTo } },
          },
          { id: "leaping-head", color, share: 0, radius: bow, ...leaping },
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
            offset: { z: fixedFrom },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
          },
          depth: half + spine,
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
          aperture: 2 * fixed,
          length: hold,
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
          aperture: 2 * bow,
        },
      ],
    },
    declareEquineStirrup({
      side: "left",
      fit: d.fit.stirrup,
      across: d.fit.tree.twist,
      // The bar is on the tree, over the barrel as the riding saddle's is, so
      // the leather lies on the flank of a narrow horse too.
      saddleBehind: d.saddleBehind,
      barHeight,
      // The seat's top, down by the measured drop.
      treadHeight: thickness - d.stirrupDrop,
      ahead: bar,
      width: d.stirrupWidth,
      drop: d.stirrupDrop,
      letOut: d.letOut, takeUp: d.takeUp, swing: d.swing, segments: d.segments,
      color,
    }),
    declareEquineReins(d),
  ];
}
