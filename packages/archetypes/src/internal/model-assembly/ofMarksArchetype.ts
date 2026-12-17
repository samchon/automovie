import {
  AutoMovieCoreAffordanceValidation,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreTransform,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMark,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeMarks } from "../../core/AutoMovieArchetypeMarks";

/** The marks of affordances. */
export function ofMarksArchetype(
  path: string,
  affordances: readonly IAutoMovieAffordance[],
  placement?: IAutoMovieTransform,
  arrow: number = AutoMovieArchetypeMarks.ARROW,
): IAutoMovieMark[] {
  const marks: IAutoMovieMark[] = [];
  for (const affordance of affordances) {
    const frame: IAutoMovieTransform =
      placement === undefined
        ? affordance.frame
        : AutoMovieCoreTransform.compose(placement, affordance.frame);
    const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieCoreRigidTransform.preparePoint({
        position: frame.translation,
        rotation: frame.rotation,
      });
    const base: Omit<IAutoMovieMark, "shape"> = {
      path: `${path}/affordance/${affordance.id}`,
      kind: `affordance/${affordance.kind}`,
      label: `${affordance.kind} affordance`,
      color: COLORS[affordance.kind],
      flagged: false,
      anchor: null,
    };
    function at(x: number, y: number, z: number): number[] {
      const p: IAutoMovieVector3 = place({ x, y, z });
      return [p.x, p.y, p.z];
    }
    const out: IAutoMovieVector3 = AutoMovieCoreTransform.axis(frame, "y");
    marks.push({
      ...base,
      shape: {
        type: "arrows",
        origins: at(0, 0, 0),
        vectors: [out.x * arrow, out.y * arrow, out.z * arrow],
      },
    });

    const length: number | undefined = affordance.length;
    const width: number | undefined = affordance.width;
    const depth: number | undefined = affordance.depth;
    const kind: IAutoMovieAffordance["kind"] = affordance.kind;
    function loop(corners: number[][]): void {
      marks.push({
        ...base,
        shape: { type: "polyline", points: corners.flat(), closed: true },
      });
    }
    if (
      length !== undefined &&
      (kind === "handle" ||
        kind === "bar" ||
        kind === "ledge" ||
        kind === "rein")
    )
      marks.push({
        ...base,
        shape: {
          type: "segments",
          points: [...at(-length / 2, 0, 0), ...at(length / 2, 0, 0)],
        },
      });
    else if (kind === "stirrup" && width !== undefined)
      marks.push({
        ...base,
        shape: {
          type: "segments",
          points: [...at(-width / 2, 0, 0), ...at(width / 2, 0, 0)],
        },
      });
    else if (kind === "seat" && width !== undefined && depth !== undefined)
      loop([
        at(-width / 2, 0, 0),
        at(width / 2, 0, 0),
        at(width / 2, 0, -depth),
        at(-width / 2, 0, -depth),
      ]);
    else if (
      (kind === "surface" || kind === "pedal") &&
      width !== undefined &&
      depth !== undefined
    )
      loop([
        at(-width / 2, 0, -depth / 2),
        at(width / 2, 0, -depth / 2),
        at(width / 2, 0, depth / 2),
        at(-width / 2, 0, depth / 2),
      ]);
    else if (
      kind === "aperture" &&
      width !== undefined &&
      affordance.height !== undefined
    )
      loop([
        at(-width / 2, 0, 0),
        at(width / 2, 0, 0),
        at(width / 2, affordance.height, 0),
        at(-width / 2, affordance.height, 0),
      ]);
    else if (
      // A wheel's rim and a circular opening are both discs across +Y.
      (kind === "wheel" || kind === "circular-aperture") &&
      affordance.radius !== undefined
    ) {
      const radius: number = affordance.radius;
      loop(
        Array.from({ length: 24 }, (_: unknown, k: number): number[] =>
          at(
            radius * Math.cos((Math.PI * k) / 12),
            0,
            radius * Math.sin((Math.PI * k) / 12),
          ),
        ),
      );
    } else if (kind === "crank" && affordance.radius !== undefined)
      marks.push({
        ...base,
        shape: {
          type: "segments",
          points: [...at(0, 0, 0), ...at(affordance.radius, 0, 0)],
        },
      });
    else if (kind === "slider" && affordance.travel !== undefined) {
      // The run from the other way's end to the forward one, the range the articulation owner states.
      const run: IOfRun =
        AutoMovieCoreAffordanceValidation.affordanceTravelRange(affordance);
      marks.push({
        ...base,
        shape: {
          type: "segments",
          points: [...at(run.minimum!, 0, 0), ...at(run.maximum!, 0, 0)],
        },
      });
    }
  }
  return marks;
}

/** A slider's run, as the articulation's range gives it. */
interface IOfRun {
  /** The least travel, metres, or null for no limit. */
  minimum: number | null;

  /** The greatest travel, metres, or null for no limit. */
  maximum: number | null;
}

/**
 * The default colour of each affordance kind's marks, sRGB hex; distinct, as
 * the instrument requires of kinds drawn together.
 */
const COLORS: Readonly<Record<IAutoMovieAffordance["kind"], number>> = {
  "stack-top": 0x1f77b4,
  handle: 0xd62728,
  socket: 0x9467bd,
  hook: 0x8c564b,
  seat: 0x2ca02c,
  surface: 0x17becf,
  bar: 0xff7f0e,
  ledge: 0xbcbd22,
  hinge: 0xe377c2,
  slider: 0x7f7f7f,
  knob: 0xaec7e8,
  button: 0xffbb78,
  trigger: 0x98df8a,
  crank: 0xff9896,
  wheel: 0xc5b0d5,
  pedal: 0xc49c94,
  stirrup: 0xf7b6d2,
  rein: 0xdbdb8d,
  aperture: 0x9edae5,
  "circular-aperture": 0x393b79,
};
