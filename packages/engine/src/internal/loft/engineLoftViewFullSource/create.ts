import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieLoftViewFullSource,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieSolidSurface,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftFrame } from "../../../geometry/AutoMovieEngineLoftFrame";
import { AutoMovieEngineLoftReliefCompose } from "../../../geometry/AutoMovieEngineLoftReliefCompose";
import { prepareOriginalViewJet } from "../../solid-construction/prepareOriginalViewJet";
import { point } from "../engineLoftSectionNative/point";
import { values as readValues } from "../engineLoftViewRead/values";
import { create as createViewSource } from "../engineLoftViewSource/create";
import type { PointReader } from "./PointReader";

export function create(
  input: IAutoMovieLoftViewFullSource.IInput,
): IAutoMovieLoftViewFullSource.IReader {
  const prepared: IAutoMovieLoftViewSource.IResult | null =
    createViewSource(input);
  if (prepared === null || !prepared.success || prepared.value === null)
    throw new AutoMovieEngineLoftAdmissionError(
      "Full native reader needs an admitted direct scalar source: " +
        JSON.stringify(prepared?.success === false ? prepared.errors : []),
    );
  const source: IAutoMovieLoftViewSource.ISource = prepared.value;
  const domain: readonly [number, number] = [
    source.domain[0],
    source.domain[1],
  ];
  const axis: IAutoMovieLoftViewFullSource.IInput["axis"] = input.axis;
  const reliefs: NonNullable<IAutoMovieLoftViewFullSource.IInput["reliefs"]> =
    [...(input.reliefs ?? [])];
  const worldJet: ReturnType<typeof prepareOriginalViewJet> =
    prepareOriginalViewJet(source, axis);

  /**
   * Each capability admits the actual owned physical domain before reading.
   */
  function admit(s: number): void {
    if (s < domain[0] || s > domain[1])
      throw new AutoMovieEngineLoftAdmissionError(
        "Full native query is outside its actual source domain.",
      );
  }

  /**
   * Value preparation requests no physical-station derivatives.
   */
  function pointAt(s: number): (t: number) => AutoMovieVector3Tuple {
    admit(s);
    const reading: IAutoMovieGeometryError.IResult<IAutoMovieLoftViewRead.IValues> =
      readValues(source, s);
    if (!reading.success)
      throw new AutoMovieEngineLoftAdmissionError(readGeometryFailureReason(reading));
    if (reading.value === null)
      throw new AutoMovieEngineLoftAdmissionError("The original view source has no admitted point reading.");
    const frame: IAutoMovieLoftSectionFrame = axis.at(s);
    const values: IAutoMovieLoftViewRead.IValues = reading.value;
    const pole: boolean = source.caps.some(
      (cap: IAutoMovieLoftViewSource.ISource["caps"][number]): boolean =>
        cap.pole === s,
    );
    if (
      pole &&
      !values.extents.every((extent: number): boolean => extent === 0)
    )
      throw new AutoMovieEngineLoftAdmissionError(
        "The original cap tip differs from its actual collapsed source.",
      );
    const read: PointReader | null = pole ? null : point(values);
    return (t: number): AutoMovieVector3Tuple => {
      const local: [number, number] | null = read === null ? null : read(t);
      const p: AutoMovieVector3Tuple =
        local === null
          ? [...frame.origin]
          : AutoMovieEngineLoftFrame.place(frame, local[0], local[1]);
      AutoMovieEngineLoftReliefCompose.point(p, reliefs, s, t, read === null);
      return p;
    };
  }

  return {
    domain,
    pointAt,
    point: (s: number, t: number): AutoMovieVector3Tuple => pointAt(s)(t),
    jet: (s: number, t: number): IAutoMovieSolidSurface.IJet => {
      admit(s);
      if (
        source.caps.some(
          (cap: IAutoMovieLoftViewSource.ISource["caps"][number]): boolean =>
            cap.pole === s,
        )
      )
        throw new AutoMovieEngineLoftAdmissionError(
          "The collapsed original pole has no regular physical2 chart.",
        );
      const original: IAutoMovieGeometryError.IResult<IAutoMovieSolidSurface.IJet> =
        worldJet(s, t);
      if (!original.success)
        throw new AutoMovieEngineLoftAdmissionError(readGeometryFailureReason(original));
      if (original.value === null)
        throw new AutoMovieEngineLoftAdmissionError("The original view source has no admitted surface jet.");
      const bare: IAutoMovieSolidSurface.IJet = original.value;
      const full: IAutoMovieLoftSurfaceJet = {
        p: bare.p,
        s: bare.u,
        t: bare.v,
        ss: bare.uu,
        st: bare.uv,
        tt: bare.vv,
      };
      AutoMovieEngineLoftReliefCompose.jet(full, reliefs, s, t);
      return {
        p: full.p,
        u: full.s,
        v: full.t,
        uu: full.ss,
        uv: full.st,
        vv: full.tt,
      };
    },
  };
}
