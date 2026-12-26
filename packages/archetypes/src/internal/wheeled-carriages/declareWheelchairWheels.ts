import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { AXLE } from "../vehicle-structures/AXLE";
import { declareSpokedWheel } from "../vehicle-structures/declareSpokedWheel";
import type { IWheelchairFittings } from "./IWheelchairFittings";
import { WHEELCHAIR_SIDES } from "./WHEELCHAIR_SIDES";
import type { measureWheelchair } from "./measureWheelchair";

/**
 * The two spoked rear wheels. A self-propelled chair's handrim is a hoop on short
 * stays from the wheel's rim, clear of it by a hand's fingers, and turns with it.
 *
 * @param at The chair's shared places.
 * @param rims Whether each wheel has a handrim.
 * @param counts How many spokes each wheel has, and how many stays hold a handrim to it.
 * @param locks Whether a lock can hold each wheel, which then turns freely only
 *   while it is off.
 */
export function declareWheelchairWheels(
  at: ReturnType<typeof measureWheelchair>,
  rims: boolean,
  counts: Readonly<Record<"wheel" | "rim", number>>,
  locks: boolean,
): IWheelchairFittings & {
  repeats: NonNullable<
    IAutoMovieModelDeclaration<AutoMovieArchetypeWheelchair.Affordance, Dimension>["repeats"]
  >;
} {
  const tyreWidth = quantity<Dimension>("tyreWidth");
  const tyreDepth = quantity<Dimension>("tyreDepth");
  const wheelRim = quantity<Dimension>("wheelRim");
  const rimTube: Bind<number> = scaled(0.5, quantity<Dimension>("rimTube"));
  const rimRadius: Bind<number> = scaled(
    0.5,
    quantity<Dimension>("rimDiameter"),
  );
  // The middle of the wheel's rim from its axle, and of the hoop from its tyre's.
  const root: Bind<number> = difference(
    at.wheel,
    sum(tyreDepth, scaled(0.5, wheelRim)),
  );
  const out: Bind<number> = sum(
    scaled(0.5, tyreWidth),
    sum(quantity<Dimension>("rimGap"), rimTube),
  );
  const alloy = { color: "alloy", density: MATERIAL_DENSITIES.aluminium };
  const sides = WHEELCHAIR_SIDES.map(({ side, sign }) => {
    const id = `wheel-${side}`;
    const place = {
      part: null,
      offset: { x: scaled(sign, at.tyre), y: at.wheel },
      ...AXLE,
    };
    const wheel = declareSpokedWheel<Dimension>({
      id,
      at: place,
      radius: at.wheel,
      build: {
        width: tyreWidth,
        tyre: tyreDepth,
        rim: wheelRim,
        hub: scaled(0.5, quantity<Dimension>("hubDiameter")),
        hubLength: quantity<Dimension>("hubLength"),
        axle: scaled(0.5, quantity<Dimension>("axleDiameter")),
        spoke: scaled(0.5, quantity<Dimension>("spokeDiameter")),
        spokes: counts.wheel,
      },
      finish: {
        tyre: {
          color: "rubber",
          density: MATERIAL_DENSITIES.rubber,
          surface: "rubber",
        },
        rim: alloy,
        spoke: { color: "alloy", density: MATERIAL_DENSITIES.steel },
      },
    });
    return { side, sign, id, place, wheel };
  });
  return {
    parts: sides.flatMap(({ side, sign, wheel }) => [
      ...wheel.parts,
      ...(rims
        ? [
            {
              id: `handrim-${side}`,
              ...alloy,
              shape: { type: "torus" as const, radius: rimRadius, tube: rimTube },
            },
            {
              // In the frame of its own copy, from the wheel's rim out to the hoop.
              id: `handrim-${side}-stay`,
              ...alloy,
              shape: {
                type: "strut" as const,
                radius: scaled(0.5, quantity<Dimension>("rimStay")),
                from: { part: null, offset: { x: root, y: scaled(sign / 2, tyreWidth) } },
                to: { part: null, offset: { x: rimRadius, y: scaled(sign, out) } },
              },
            },
          ]
        : []),
    ]),
    fits: sides.flatMap(({ side, id, wheel }) => [
      ...wheel.fits,
      // A hoop's stays run from the wheel's rim into the hoop.
      ...(rims
        ? [{ parts: [id, `${id}-rim`, `handrim-${side}`, `handrim-${side}-stay`], depth: rimTube }]
        : []),
    ]),
    connections: sides.flatMap(({ side, sign, id, wheel }) => [
      ...wheel.connections,
      ...(rims
        ? [
            {
              parent: { part: id, offset: { y: scaled(sign, out) } },
              child: { part: `handrim-${side}` },
            },
          ]
        : []),
    ]),
    repeats: sides.flatMap(({ side, id, wheel }) => [
      ...wheel.repeats,
      ...(rims
        ? [
            {
              parts: [`handrim-${side}-stay`],
              at: { part: id },
              course: { type: "circle" as const },
              count: counts.rim,
            },
          ]
        : []),
    ]),
    joints: touching(sides.flatMap(({ side, sign, place, wheel }) => [
      {
        id: `${side}Spin` as const,
        kind: "hinge" as const,
        at: place,
        carries: [
          ...wheel.moving,
          ...(rims
            ? [
                `handrim-${side}`,
                ...Array.from({ length: counts.rim }, (_, k) => `handrim-${side}-stay-${k}`),
              ]
            : []),
        ],
        rides: null,
        travel: 360,
        rollingRadius: at.wheel,
        ...(locks ? {} : { strength: FREE_AXLE }),
      },
      ...(rims
        ? [
            {
              // The hoop a hand turns, which goes round with the wheel.
              id: `${side}RimGrip` as const,
              kind: "hinge" as const,
              at: {
                part: `handrim-${side}`,
                axes: "model" as const,
                facing: {
                  out: { x: -sign, y: 0, z: 0 },
                  along: { x: 0, y: 0, z: 1 },
                },
              },
              carries: [],
              aperture: quantity<Dimension>("rimTube"),
              radius: rimRadius,
            },
          ]
        : []),
    ])),
    sites: [],
  };
}
type Dimension = AutoMovieArchetypeWheelchair.Dimension;

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;
