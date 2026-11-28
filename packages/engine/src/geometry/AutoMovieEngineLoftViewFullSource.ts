import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieLoftViewFullSource,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "./AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftFrame } from "./AutoMovieEngineLoftFrame";
import { AutoMovieEngineLoftReliefCompose } from "./AutoMovieEngineLoftReliefCompose";
import { AutoMovieEngineLoftSectionNative } from "./AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftViewRead } from "./AutoMovieEngineLoftViewRead";
import { AutoMovieEngineLoftViewSource } from "./AutoMovieEngineLoftViewSource";
import { loftViewWorldJet } from "./construction/internal/loftViewWorldJet";

/**
 * Original native field values and physical2 before any loft or mesh.
 * Relief/shift composition is shared with chain consumers. This reader owns no
 * emitted rows, fitted source, legacy lift or geometry process.
 */
export namespace AutoMovieEngineLoftViewFullSource {
  /** Prepare the actual direct field and provide station-scoped point readers. */
  export function create(
    input: IAutoMovieLoftViewFullSource.IInput,
  ): IAutoMovieLoftViewFullSource.IReader {
    const prepared: IAutoMovieLoftViewSource.IResult | null =
      AutoMovieEngineLoftViewSource.create(input);
    if (prepared === null || prepared.source === null)
      throw new AutoMovieEngineLoftAdmissionError(
        "Full native reader needs an admitted direct scalar source: " +
          JSON.stringify(prepared?.diagnostics ?? []),
      );
    const source: IAutoMovieLoftViewSource.ISource = prepared.source;
    const domain: readonly [number, number] = [
      source.domain[0],
      source.domain[1],
    ];
    const axis: IAutoMovieLoftViewFullSource.IInput["axis"] = input.axis;
    const reliefs: NonNullable<IAutoMovieLoftViewFullSource.IInput["reliefs"]> =
      [...(input.reliefs ?? [])];

    /*
     * Each capability admits the actual owned physical domain before reading.
     */
    function admit(s: number): void {
      if (s < domain[0] || s > domain[1])
        throw new AutoMovieEngineLoftAdmissionError(
          "Full native query is outside its actual source domain.",
        );
    }

    /*
     * Value preparation requests no physical-station derivatives.
     */
    function pointAt(s: number): (t: number) => V {
      admit(s);
      const reading: IAutoMovieResult<IAutoMovieLoftViewRead.IValues> =
        AutoMovieEngineLoftViewRead.values(source, s);
      if (!reading.success)
        throw new AutoMovieEngineLoftAdmissionError(reading.reason);
      const values: IAutoMovieLoftViewRead.IValues = reading.value;
      const frame: IAutoMovieLoftSectionFrame = axis.at(s);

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
      const sample: ReturnType<typeof AutoMovieEngineLoftSectionNative.point> | null =
        pole ? null : AutoMovieEngineLoftSectionNative.point(values);
      return (t: number): V => {
        const local: [number, number] | null =
          sample === null ? null : sample(t);
        const p: V =
          local === null
            ? [...frame.origin]
            : AutoMovieEngineLoftFrame.place(frame, local[0], local[1]);
        AutoMovieEngineLoftReliefCompose.point(p, reliefs, s, t, pole);
        return p;
      };
    }

    return {
      domain,
      pointAt,
      point: (s: number, t: number): V => pointAt(s)(t),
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
        const original: IAutoMovieResult<IAutoMovieSolidSurface.IJet> =
          loftViewWorldJet(source, axis, s, t);
        if (!original.success)
          throw new AutoMovieEngineLoftAdmissionError(original.reason);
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
}

/*
 * A fresh world coordinate or derivative vector.
 */
type V = AutoMovieVector3Tuple;
