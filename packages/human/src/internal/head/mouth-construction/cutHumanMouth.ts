import { AutoMovieEngineViewLoft } from "@automovie/engine";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieSolidSurface,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import { humanMouthCreate } from "../mouth/humanMouthCreate";
import type { IHumanMouthConstructionParams } from "./IHumanMouthConstructionParams";
import type { IHumanMouthPlacement } from "./IHumanMouthPlacement";
import type { IHumanMouthValleyRow } from "./IHumanMouthValleyRow";
import { humanOralSac } from "./humanOralSac";
import { humanOralSacRails } from "./humanOralSacRails";
import { readHumanMouthInputs } from "./readHumanMouthInputs";

/**
 * Open the oral fissure in the host skin and line the mouth behind it.
 *
 * The fissure is a port whose loop is the lips' contact line: an ellipse in
 * the host chart one closed rim's offset tall (`HUMAN_MOUTH_CLOSED` each side,
 * generalization.md, Mouth) and reaching the cheilia in phase, bent in station
 * along the valley so its rims lie on the line. The band leaves the rim as a
 * crease backward (`-X`), so the lips' two linings press together across the
 * slit at rest, and recesses into the oral sac (`humanOralSac`), meeting it
 * where the sac reaches the vestibule's front wall (`humanOralSacRails`), its
 * columns paired by length.
 *
 * @param placed The head's landmarks and host chart.
 * @param host The tree the fissure is cut into.
 * @param hostFace The host face the lips lie on.
 * @param sources The tree's source parts; the sac is added.
 * @param params The construction's parameters.
 * @returns The port, and the mouth placed from the head.
 */
export function cutHumanMouth(
  placed: IHumanMouthPlacement,
  host: IAutoMovieConstructionNode,
  hostFace: string,
  sources: Map<string, IAutoMovieViewPart>,
  params: IHumanMouthConstructionParams,
): {
  node: IAutoMovieConstructionNode;
  mouth: IAutoMovieHumanMouthConstruction.IOutput;
} {
  const trunk: IAutoMovieViewPart | undefined = sources.get(hostFace);
  if (trunk === undefined)
    throw new Error("mouth port requires the host's source");
  const surface: IAutoMovieSolidSurface | null =
    AutoMovieEngineViewLoft.create(trunk).surface;
  if (surface === null) throw new Error("mouth port requires the host's surface");
  const { inputs, valley } = readHumanMouthInputs(placed, surface, params);
  const mouth: IAutoMovieHumanMouthConstruction.IOutput = humanMouthCreate(
    inputs,
  );

  const sac = humanOralSac(mouth.mouth, params);
  const sacSurface: IAutoMovieSolidSurface | null =
    AutoMovieEngineViewLoft.create(sac.part).surface;
  if (sacSurface === null) throw new Error("mouth port requires the sac's surface");
  const rails: number[] = humanOralSacRails(
    sacSurface,
    mouth.mouth,
    sac.back,
    sac.front,
    params.port.rails,
  );
  sources.set(sac.part.name, sac.part);

  // The valley's station at an even share of the loop's phase reach, by
  // linear reading between its rows.
  const middle: IHumanMouthValleyRow = valley[0]!;
  const semi: number = valley.at(-1)!.phase - middle.phase;
  function stationAt(share: number): number {
    const phase: number = middle.phase + Math.abs(share) * semi;
    let k: number = 0;
    while (k + 2 < valley.length && valley[k + 1]!.phase < phase) ++k;
    const a: IHumanMouthValleyRow = valley[k]!;
    const b: IHumanMouthValleyRow = valley[k + 1]!;
    const t: number = (phase - a.phase) / (b.phase - a.phase);
    return a.station + t * (b.station - a.station);
  }
  const half: number = params.contactSamples;
  const bend: number[] = Array.from(
    { length: 2 * half + 1 },
    (_: unknown, i: number): number =>
      (stationAt(-1 + i / half) - middle.station) / 1000,
  );
  return {
    node: {
      type: "port",
      name: "mouth.port",
      host,
      hostFace,
      loop: {
        centre: { station: middle.station / 1000, phase: middle.phase },
        semi: {
          stationMetres: HUMAN_MOUTH_CLOSED / 1000,
          phaseRadians: semi,
        },
        sense: 1,
        bend,
      },
      band: "band.mouth",
      part: { type: "source", name: sac.part.name, source: sac.part.name },
      partFace: sac.part.name,
      recess: true,
      crease: [-1, 0, 0],
      partEnd: "top",
      rail: rails[0]!,
      rails,
      correspondence: "length",
      count: params.port.columns,
      rows: params.port.rows,
      collar: params.port.collarMm.map((x: number): number => x / 1000),
    },
    mouth,
  };
}
