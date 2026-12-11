import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieConstructionNativeProfile,
  IAutoMovieConstructionProfile,
  IAutoMovieConstructionProfileGuide,
  IAutoMovieConstructionProfileSource,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieViewPart,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftSectionNative } from "../../geometry/AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftViewRead } from "../../geometry/AutoMovieEngineLoftViewRead";
import { AutoMovieEngineLoftViewSource } from "../../geometry/AutoMovieEngineLoftViewSource";
import type { IConstructionNativeProfileStation } from "./IConstructionNativeProfileStation";

export function constructionNativeProfile(
  part: IAutoMovieViewPart,
  identity: IAutoMovieConstructionNativeProfile.IIdentity,
): IAutoMovieConstructionProfileSource {
  if (
    !identity.material ||
    !identity.binding ||
    !identity.revisions.source ||
    !identity.revisions.constraints ||
    !identity.revisions.topology
  )
    throw new AutoMovieEngineLoftAdmissionError(
      "Native profile requires actual material/binding owners and source dependency identities.",
    );
  const prepared: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(part);
  if (prepared === null || prepared.source === null)
    throw new AutoMovieEngineLoftAdmissionError(
      `Native profile needs its actual direct scalar source: ${JSON.stringify(prepared?.diagnostics ?? [])}`,
    );
  const source: IAutoMovieLoftViewSource.ISource = prepared.source;
  const curveId: string = `${part.name}.native`;
  const domain: [number, number] = [
    source.domain[0] / 1000,
    source.domain[1] / 1000,
  ];
  const definition: IAutoMovieConstructionProfile = {
    name: part.name,
    domain,
    plane: `${part.name}.plane`,
    loops: [
      {
        id: `${part.name}.loop`,
        kind: "outer",
        orientation: 1,
        domain: [...domain],
        pole: part.pole,
        pieces: [
          {
            id: curveId,
            source: curveId,
            clock: [0, 2 * Math.PI],
            direction: 1,
            branch: part.name,
          },
        ],
      },
    ],
    guides: [0, 1, 2, 3].map(
      (q: number): IAutoMovieConstructionProfileGuide => ({
        id: `${part.name}.guide.${q}`,
        piece: curveId,
        clock: (q * Math.PI) / 2,
      }),
    ),
    regions: [
      {
        id: part.name,
        logicalParts: [part.name],
        pieces: [curveId],
        material: identity.material,
        binding: identity.binding,
      },
    ],
    revisions: { ...identity.revisions },
  };

  /*
   * Caller lifetime bounds reuse to the latest immutable station only.
   */
  let latest: IConstructionNativeProfileStation | undefined;
  function at(station: number): IConstructionNativeProfileStation {
    if (station < source.domain[0] || station > source.domain[1])
      throw new AutoMovieEngineLoftAdmissionError(
        "Native profile query is outside its actual source domain.",
      );
    if (latest?.at === station) return latest;
    const reading: IAutoMovieResult<IAutoMovieLoftViewRead.IValues, IAutoMovieGeometryError> =
      AutoMovieEngineLoftViewRead.values(source, station);
    if (!reading.success)
      throw new AutoMovieEngineLoftAdmissionError(readGeometryFailureReason(reading));
    const values: IAutoMovieLoftViewRead.IValues = reading.value;
    const value: IConstructionNativeProfileStation = {
      at: station,
      point: values.extents.every((extent: number): boolean => extent === 0)
        ? null
        : AutoMovieEngineLoftSectionNative.point(values),
      values,
      phase: undefined,
      jet: undefined,
    };
    latest = value;
    return value;
  }
  const curve: IAutoMovieConstructionProfileSource.ICurve = {
    domain: source.domain,
    clock: [0, 2 * Math.PI],
    period: 2 * Math.PI,
    point: (station: number, phase: number): [number, number] =>
      at(station).point?.(phase) ?? [0, 0],
    phase: (
      station: number,
      phase: number,
    ): IAutoMovieConstructionProfileSource.IPhase => {
      const current: IConstructionNativeProfileStation = at(station);
      if (current.point === null) return { p: [0, 0], t: [0, 0], tt: [0, 0] };
      current.phase ??= AutoMovieEngineLoftSectionNative.phase(current.values);
      return current.phase(phase);
    },
    jet: (
      station: number,
      phase: number,
    ): IAutoMovieConstructionProfileSource.IJet | null => {
      const current: IConstructionNativeProfileStation = at(station);
      if (current.point === null) return null;
      if (current.jet === undefined) {
        const inputs: IAutoMovieResult<IAutoMovieLoftViewRead.IJets, IAutoMovieGeometryError> =
          AutoMovieEngineLoftViewRead.jets(source, station);
        if (!inputs.success) return null;
        current.jet = AutoMovieEngineLoftSectionNative.jet(inputs.value);
      }
      return current.jet(phase);
    },
  };
  return {
    definition,
    plane: { id: definition.plane, axis: part.axis },
    curves: new Map([[curveId, curve]]),
  };
}
