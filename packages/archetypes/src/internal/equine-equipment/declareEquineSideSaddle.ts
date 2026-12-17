import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_SIDE_SADDLE_HEAD } from "./EQUINE_SIDE_SADDLE_HEAD";
import { EQUINE_SIDE_SADDLE_SHORTER } from "./EQUINE_SIDE_SADDLE_SHORTER";
import { EQUINE_SIDE_SADDLE_WEIGHT } from "./EQUINE_SIDE_SADDLE_WEIGHT";
import { EQUINE_SIDE_SADDLE_WIDTH } from "./EQUINE_SIDE_SADDLE_WIDTH";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareEquineReins } from "./declareEquineReins";
import { declareEquineStirrup } from "./declareEquineStirrup";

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
  const { d, back, side: flank, saddle } = props;
  const { near, rise } = EQUINE_SIDE_SADDLE_HEAD;
  const color = "#3a2a20";
  const half: number = EQUINE_SIDE_SADDLE_WIDTH / 2;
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
          parent: { part: null, offset: { y: back, z: saddle } },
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
          at: {
            part: "leaping-head",
            axes: "model",
            facing: { out: { x: 0, y: -1, z: 0 }, along: "y" },
          },
          aperture: 0.04,
          length: 0.1175,
        },
      ],
    },
    declareEquineStirrup({
      side: "left",
      bar: { part: null, offset: { x: half, y: back + 0.02 } },
      tread: {
        x: flank + 0.03,
        y: back + 0.04 - d.stirrupDrop + EQUINE_SIDE_SADDLE_SHORTER,
        z: saddle - 0.12,
      },
      width: d.stirrupWidth,
      drop: d.stirrupDrop - EQUINE_SIDE_SADDLE_SHORTER,
      leathers: [
        HORSE_BANDS.stirrupDrop.minimum - EQUINE_SIDE_SADDLE_SHORTER,
        HORSE_BANDS.stirrupDrop.maximum - EQUINE_SIDE_SADDLE_SHORTER,
      ],
      color,
    }),
    declareEquineReins(props),
  ];
}
