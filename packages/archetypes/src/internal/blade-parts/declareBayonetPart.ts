import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { MEASURE } from "../authored-measures/MEASURE";
import { carvedForm } from "../detail-forms/carvedForm";
import { LONG_GUN_BUILD } from "../firearm-geometry/LONG_GUN_BUILD";
import { SOCKET_BAYONET_FORM } from "../firearm-geometry/SOCKET_BAYONET_FORM";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { turnedPiece } from "../object-parts/turnedPiece";
import { STAGE_BAYONET_SIZES } from "../stage-prop-geometry/STAGE_BAYONET_SIZES";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, most, arcsine } = MEASURE;

const { collar, hollow, taper } = SOCKET_BAYONET_FORM;

/** The foam skin of a stand-in with the core that gives it its recorded mass, kg/m³. */
const STAND_IN = { matter: "foam", kgPerM3: 4400 } as const;

/** A forged neck, slimmer between the socket and the shoulder. */
const NECK = carvedForm("z", [
  [0, 1, 1, 4],
  [0.5, 0.78, 0.82, 3],
  [1, 1, 1, 4],
]);

/**
 * A socket bayonet for a muzzle at the origin that points up `+Y`. Its socket runs down from there,
 * slotted toward `-Z` for the barrel's stud, and its blade stands one crank off toward `+Z`.
 */
export function declareBayonetPart(
  params: AutoMovieArchetypeStageBayonet.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    { ...STAGE_BAYONET_SIZES, barrelRadius: LONG_GUN_BUILD.barrelRadius },
    params,
  );
  const { blade, socket, crank, crankHeight, width, back, ridge, wall, slotEnd } = size;
  const bore: Measure = plus(size.barrelRadius, size.gap);
  const outer: Measure = plus(bore, wall);
  const neck: Measure = most(wall, less(crank, outer));
  /** The angle from the middle of the slot to its side, degrees. */
  const open: Measure = arcsine(over(times(0.5, size.slot), bore));
  const height = (at: number): Measure => times(at - 1, socket);
  const [foot, rim, end] = collar;
  const pieces: Readonly<Record<string, IObjectPart.IPiece>> = {
    "socket-slotted": turnedPiece(
      [
        { y: height(foot[0]), radius: plus(outer, times(foot[1], wall)), bore },
        { y: height(rim[0]), radius: plus(outer, times(rim[1], wall)), bore },
        { y: height(end[0]), radius: outer, bore },
        { y: times(-1, slotEnd), radius: outer, bore },
      ],
      { ...STAND_IN, arc: { from: plus(-90, open), to: less(270, open) } },
    ),
    "socket-ring": turnedPiece(
      [
        { y: times(-1, slotEnd), radius: outer, bore },
        { y: 0, radius: outer, bore },
      ],
      STAND_IN,
    ),
    crank: boxPiece([times(0.5, width), crankHeight, neck], {
      ...STAND_IN,
      at: [0, times(-0.5, crankHeight), less(crank, times(0.5, neck))],
    }),
    blade: {
      ...STAND_IN,
      at: [0, times(0.5, blade), crank],
      shape: {
        type: "convex",
        points: [
          { x: times(-0.5, width), y: times(-0.5, blade), z: times(-1, back) },
          { x: times(0.5, width), y: times(-0.5, blade), z: times(-1, back) },
          { x: 0, y: times(-0.5, blade), z: ridge },
          { x: 0, y: times(0.5, blade), z: 0 },
        ],
      },
      volume: times(1 / 6, times(times(width, blade), plus(back, ridge))),
      drawing: Sketch.loft<string>(
        taper.map(([at, left]) =>
          Sketch.section<string>(
            times(at - 0.5, blade),
            bladeSection.map(([across, forward]) => ({
              point: [
                times(0.5 * left * across, width),
                less(times(left * forward, ridge), times(left * Math.abs(across), back)),
              ] as const,
              corner: true,
            })),
          ),
        ),
      ),
    },
  };
  return declareObjectPart({
    ...(kg !== undefined ? { kg } : {}),
    pieces: dressPieces(pieces, [[/^crank$/, NECK]]),
    sites: {
      mount: { surface: { type: "round", radius: bore } },
      grip: {
        ...bodyGrip([0, times(-0.5, socket), 0], "y+z", socket, outer, { matter: STAND_IN.matter }),
        holds: { turnX: { type: "open" } },
      },
      tip: { at: [0, blade, crank], surface: { type: "point" }, matter: STAND_IN.matter },
    },
  });
}

/** One side of the blade's section from its edge toward its ridge. */
const face: readonly (readonly [across: number, forward: number])[] = [
  [1, 0],
  ...hollow.map(([way, left]) => [left * (1 - way), left * way] as const),
];

/**
 * The blade's section round from its edge at `+X` over the ridge to the other edge: shares of half
 * its width across, and of the ridge forward. What lies across lies as much of the back behind.
 */
const bladeSection: readonly (readonly [across: number, forward: number])[] = [
  ...face,
  [0, 1],
  ...[...face].reverse().map(([across, forward]) => [-across, forward] as const),
];
