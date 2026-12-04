import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeDoubleScullData } from "../AutoMovieArchetypeDoubleScullData";
import { AutoMovieArchetypeDoubleScull } from "../../../vehicles/AutoMovieArchetypeDoubleScull";

/** Build a two-station racing shell with four articulated sculls. */
export function createDoubleScullArchetype(
  params: AutoMovieArchetypeDoubleScull.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeDoubleScull.Affordance,
  AutoMovieArchetypeDoubleScull.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDoubleScull.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "doubleScull",
      AutoMovieArchetypeDoubleScull.UNITS,
      seed,
      params,
    );
  const dimensions: Record<AutoMovieArchetypeDoubleScull.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeDoubleScull.BANDS);
  const builder: Build = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: "double scull",
    material: "composite",
    acoustic: "plastic",
    draw,
  });
  shell(builder, dimensions.length, dimensions.beam);
  station(builder, "bow", 0.83, dimensions.oarLength);
  station(builder, "stroke", -0.96, dimensions.oarLength);
  return builder.build(dimensions.mass);
}

const PAINT: string = "#eeeae0";

const DECK: string = "#a32725";

const CARBON: string = "#282d34";

const WALL: number = 0.009;

/*
 * The two sides' heights of work above the seat, metres (`scull`).
 */
const WORK: Readonly<IWork> = {
  high: 0.17,
  low: 0.155,
};

/*
 * The two sides' heights of work (`WORK`).
 */
interface IWork {
  /*
   * The higher lock's, the left scull's, metres.
   */
  high: number;

  /*
   * The lower lock's, the right scull's, metres.
   */
  low: number;
}

const RIM: number = 0.13;

const FLOOR: number = -0.14;

const SEAT: Readonly<ISeat> = {
  y: 0.16,
  depth: 0.24,
  width: 0.29,
  travel: 0.48,
};

const PLATE: Readonly<IPlate> = {
  width: 0.11,
  depth: 0.26,
  tilt: 37,
};

/*
 * Loft thin polygonal walls along one shared section family, with deck caps
 * outside the two footwells.
 */
function shell(builder: Build, length: number, beam: number): void {
  const sections: readonly IShellSection[] = [
    { z: -length / 2, width: 0.008, bottom: 0.072 },
    { z: -length * 0.37, width: beam * 0.38, bottom: -0.055 },
    { z: -length * 0.22, width: beam, bottom: FLOOR },
    { z: length * 0.22, width: beam, bottom: FLOOR },
    { z: length * 0.38, width: beam * 0.56, bottom: -0.055 },
    { z: length / 2, width: 0.008, bottom: 0.072 },
  ];
  function wall(
    s: (typeof sections)[number],
    inset: boolean,
  ): IAutoMovieVector3[] {
    const half: number = s.width / 2;
    const w: number = inset ? half * 0.92 : half;
    const floor: number = s.bottom + (inset ? WALL : 0);
    const chine: number = inset ? WALL : 0;
    return [
      AutoMovieArchetypeDoubleScullData.v(-w * 1.1, RIM, s.z),
      AutoMovieArchetypeDoubleScullData.v(-w, chine, s.z),
      AutoMovieArchetypeDoubleScullData.v(-w * 0.57, floor, s.z),
      AutoMovieArchetypeDoubleScullData.v(w * 0.57, floor, s.z),
      AutoMovieArchetypeDoubleScullData.v(w, chine, s.z),
      AutoMovieArchetypeDoubleScullData.v(w * 1.1, RIM, s.z),
    ];
  }
  const rings = sections.map((s) => ({
    inner: wall(s, true),
    outer: wall(s, false),
  }));
  for (let i: number = 0; i < rings.length - 1; i++) {
    const a = rings[i]!;
    const b = rings[i + 1]!;
    for (let j: number = 0; j < a.outer.length - 1; j++)
      builder.convex(
        `shell-${i}-${j}`,
        [a, b].flatMap((r) => [
          r.outer[j]!,
          r.outer[j + 1]!,
          r.inner[j]!,
          r.inner[j + 1]!,
        ]),
        undefined,
        { color: PAINT },
      );
    if (i !== 2)
      builder.convex(
        `deck-${i}`,
        [a, b]
          .flatMap((r) => [r.outer[0]!, r.outer[5]!])
          .flatMap((point) => [point, { ...point, y: point.y - WALL }]),
        undefined,
        { color: DECK },
      );
  }
}

/*
 * Build one seat on two rails, the angled feet and a pair of articulated
 * sculls.
 */
function station(
  builder: Build,
  id: AutoMovieArchetypeDoubleScull.Station,
  at: number,
  oarLength: number,
): void {
  const slide: AutoMovieArchetypeDoubleScull.Affordance = `${id}Slide`;
  const coaster: string = `${id}-seat`;
  const front: number = at - SEAT.depth / 2;
  const railY: number = SEAT.y - 0.045;
  for (const side of [-1, 1])
    builder.box(
      `${id}-rail-${side}`,
      AutoMovieArchetypeDoubleScullData.v(
        0.023,
        0.035,
        SEAT.travel + SEAT.depth,
      ),
      AutoMovieArchetypeDoubleScullData.v(
        side * 0.105,
        railY,
        at + SEAT.travel / 2,
      ),
      { color: CARBON },
    );
  builder.box(
    coaster,
    AutoMovieArchetypeDoubleScullData.v(SEAT.width, 0.03, SEAT.depth),
    AutoMovieArchetypeDoubleScullData.v(0, SEAT.y - 0.015, at),
    {
      color: CARBON,
    },
  );
  builder.affordance({
    id: slide,
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieArchetypeDoubleScullData.v(0, railY, at),
      AutoMovieArchetypeDoubleScullData.v(0, 1, 0),
      AutoMovieArchetypeDoubleScullData.v(0, 0, 1),
    ),
    extent: null,
    travel: SEAT.travel,
    parts: [coaster],
  });
  builder.affordance({
    id: `${id}Seat`,
    kind: "seat",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieArchetypeDoubleScullData.v(0, SEAT.y, front),
      AutoMovieArchetypeDoubleScullData.v(0, 1, 0),
      AutoMovieArchetypeDoubleScullData.v(-1, 0, 0),
    ),
    extent: null,
    depth: SEAT.depth,
    width: SEAT.width,
    rides: slide,
  });
  const footRotation = AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieArchetypeDoubleScullData.v(1, 0, 0),
)(
    PLATE.tilt,
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    footRotation,
    AutoMovieArchetypeDoubleScullData.v(0, 1, 0),
  );
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    footRotation,
    AutoMovieArchetypeDoubleScullData.v(0, 0, -1),
  );
  for (const [side, sign] of [
    ["Left", -1],
    ["Right", 1],
  ] as const) {
    const name: `${AutoMovieArchetypeDoubleScull.Station}${typeof side}` = `${id}${side}`;
    const foot: IAutoMovieVector3 = AutoMovieArchetypeDoubleScullData.v(
      sign * 0.067,
      -0.015,
      at - 0.47,
    );
    builder.box(
      `${name}-footplate`,
      AutoMovieArchetypeDoubleScullData.v(PLATE.width, 0.024, PLATE.depth),
      foot,
      {
        color: CARBON,
        rotation: footRotation,
      },
    );
    builder.affordance({
      id: `${name}Foot`,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.add(
          foot,
          AutoMovieEngineVector3.scale(normal, 0.012),
        ),
        normal,
        along,
      ),
      extent: null,
      width: PLATE.width,
      depth: PLATE.depth,
    });
    scull(builder, name, at - 0.035, sign, oarLength);
  }
}

/*
 * A scull's swivel, dip, shaft, blade and handle are attached to the same
 * oarlock pivot.
 */
function scull(
  builder: Build,
  name: `${AutoMovieArchetypeDoubleScull.Station}${AutoMovieArchetypeDoubleScull.Side}`,
  z: number,
  sign: number,
  length: number,
): void {
  const inboard: number = 0.88;
  const bladeLength: number = 0.44;
  const gripLength: number = 0.115;
  const bladeEnd: number = length - inboard;
  // The height of work, the swivel above the seat: 0.14 to 0.18 m in a
  // sculling shell, one side 1 to 2 cm higher so the crossing handles pass
  // one over the other (Nolte, Rowing Faster, 2nd ed., 2011, rigging; FISA
  // rigging charts).
  const pivot: IAutoMovieVector3 = AutoMovieArchetypeDoubleScullData.v(
    sign * 0.795,
    SEAT.y + (sign < 0 ? WORK.high : WORK.low),
    z,
  );
  function at(distance: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      pivot,
      AutoMovieArchetypeDoubleScullData.v(sign * distance, 0, 0),
    );
  }
  const along: IAutoMovieVector3 = AutoMovieArchetypeDoubleScullData.v(
    sign,
    0,
    0,
  );
  const up: IAutoMovieVector3 = AutoMovieArchetypeDoubleScullData.v(0, 1, 0);
  const turn: AutoMovieArchetypeDoubleScull.Affordance = `${name}Sweep`;
  const dip: AutoMovieArchetypeDoubleScull.Affordance = `${name}Dip`;
  const grip: string = `${name}-grip`;
  const shaft: string = `${name}-shaft`;
  const blade: string = `${name}-blade`;
  builder.rod(
    `${name}-rigger`,
    0.016,
    AutoMovieArchetypeDoubleScullData.v(sign * 0.17, RIM, z + 0.24),
    pivot,
    {
      color: CARBON,
    },
  );
  builder.rod(grip, 0.017, at(-inboard), at(-inboard + gripLength), {
    color: CARBON,
  });
  builder.rod(
    shaft,
    0.019,
    at(-inboard + gripLength),
    at(bladeEnd - bladeLength),
    {
      color: CARBON,
    },
  );
  builder.box(
    blade,
    AutoMovieArchetypeDoubleScullData.v(bladeLength, 0.22, 0.012),
    at(bladeEnd - bladeLength / 2),
    {
      color: DECK,
    },
  );
  builder.affordance({
    id: turn,
    kind: "wheel",
    frame: AutoMovieArchetypeFrame.facing(
      pivot,
      AutoMovieArchetypeDoubleScullData.v(0, -sign, 0),
      AutoMovieArchetypeDoubleScullData.v(0, 0, 1),
    ),
    extent: null,
    travel: 60,
  });
  builder.affordance({
    id: dip,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      pivot,
      AutoMovieArchetypeDoubleScullData.v(0, 0, sign),
      along,
    ),
    extent: null,
    travel: 15,
    reverse: 20,
    parts: [grip, shaft, blade],
    rides: turn,
  });
  builder.affordance({
    id: `${name}Handle`,
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      at(-inboard + gripLength / 2),
      up,
      AutoMovieEngineVector3.scale(along, -1),
    ),
    extent: null,
    grip: "power",
    aperture: 0.034,
    length: gripLength,
    rides: dip,
  });
  builder.affordance({
    id: `${name}BladeTip`,
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      at(bladeEnd),
      along,
      AutoMovieArchetypeDoubleScullData.v(0, 0, 1),
    ),
    extent: null,
    width: 0.012,
    depth: 0.22,
    rides: dip,
  });
}

type Build = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeDoubleScull.Affordance,
  AutoMovieArchetypeDoubleScull.Dimension
>;

interface ISeat {
  y: number;
  depth: number;
  width: number;
  travel: number;
}

interface IPlate {
  width: number;
  depth: number;
  tilt: number;
}

interface IShellSection {
  z: number;
  width: number;
  bottom: number;
}
