import type {
  IAutoMovieError,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { PlaygroundConstraintRefusal } from "../../playground/package/PlaygroundConstraintRefusal";
import { playgroundTrousers } from "../../playground/package/playgroundTrousers";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { ITake } from "../structures/ITake";

type SoftPropDomain = NonNullable<IAutoMovieMotionPerformance.IProp["soft"]>;

/** Narrow soft-domain shape inspected when preparing take textile tracks. */
export type TextileSoftDomain =
  | {
    readonly type: "lattice";
    readonly lattice: { readonly columns: number };
    readonly contact?: { readonly thickness?: number } | null;
  }
  | {
    readonly type: "textile";
    readonly columns: number;
  }
  | { readonly type: "indexed-cloth" }
  | { readonly type: "layer" }
  | { readonly type: "clothFollow"; readonly cloth: TextileSoftDomain }
  | {
    readonly type: Exclude<
      SoftPropDomain["type"],
      "lattice" | "textile" | "indexed-cloth" | "clothFollow"
    >;
  };

/** Minimal built-performance contract required to bind take textile tracks. */
export interface ITextileSourceInput {
  readonly textiles?: readonly {
    readonly id: string;
    readonly soft?: TextileSoftDomain;
  }[];
  readonly models?: ReadonlyMap<
    string,
    { readonly dimensions: Readonly<Partial<Record<string, number>>> }
  >;
  readonly performance: {
    readonly interval: IAutoMoviePerformanceReader["interval"];
    readonly read: (
      instant: IAutoMoviePerformanceReader.IInstant,
    ) => IAutoMovieResult<Pick<IAutoMoviePerformanceReader.ISample, "effects">, IAutoMovieError, null>;
  };
}

/**
 * Prepare each admitted native textile once, then bind a new set of tracks to
 * the frame grid of each recording. Consumes the compiler's displayed cloth
 * surfaces directly from `sample.effects` without projecting particles locally.
 */
export function prepareTakeTextiles(
  built: ITextileSourceInput,
  objects: readonly { readonly subject: string; readonly soft?: { readonly staff?: string } }[],
  garments: readonly IPlaygroundComposition.IGarment[],
): IAutoMovieResult<ITextileSource, IAutoMovieError> {
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  const textiles = built.textiles ?? [];
  let openingEffects: readonly IAutoMoviePerformanceReader.IEffect[] | undefined;
  let openingFailed: boolean = false;
  if (textiles.length > 0) {
    const probe = built.performance.read({ filmSecond: built.performance.interval.start });
    warnings.push(...(probe.warnings ?? []));
    if (!probe.success) {
      errors.push(...probe.errors);
      openingFailed = true;
    } else {
      openingEffects = probe.value.effects;
    }
  }
  const readers = textiles.flatMap(({ id: subject, soft }) => {
    if (soft === undefined) throw new Error(`No soft domain for ${subject}`);
    const domain = soft.type === "clothFollow" ? soft.cloth : soft;
    if (
      domain.type !== "indexed-cloth" &&
      domain.type !== "lattice" &&
      domain.type !== "textile" &&
      domain.type !== "layer"
    ) {
      errors.push(PlaygroundConstraintRefusal.finding(
        subject, "soft", domain.type,
        `The ${domain.type} declaration has no compiled surface for recording.`,
        "Supply the compiled particle domain for this take.",
      ));
      return [];
    }
    const staff = objects.find((object) => object.subject === subject)?.soft?.staff;
    const sewn: boolean = garments.some((garment) => garment.subject === subject);
    const columns: number | undefined =
      domain.type === "lattice"
        ? domain.lattice.columns
        : domain.type === "textile"
          ? domain.columns
          : undefined;
    let cordRadius: number | undefined;
    if (columns === 1) {
      if (domain.type === "lattice") {
        cordRadius = domain.contact?.thickness;
      } else if (domain.type === "textile") {
        const diameter: number | undefined = built.models?.get(subject)?.dimensions["diameter"];
        if (diameter !== undefined && diameter > 0) cordRadius = diameter / 2;
      }
    }
    if (columns === 1 && cordRadius === undefined) {
      errors.push(PlaygroundConstraintRefusal.finding(
        subject, "soft.contact.thickness", cordRadius,
        `Soft cord ${subject} has no physical radius.`,
        "Supply a physical cord with a contact radius.",
      ));
      return [];
    }
    if (openingFailed) return [];
    const openingSurface = findClothEffect(openingEffects, subject);
    if (openingSurface === undefined) {
      errors.push(PlaygroundConstraintRefusal.finding(
        subject, "effects", null,
        `The compiler produced no displayed cloth surface for ${subject} at ${built.performance.interval.start} s.`,
        "Ensure the performance prepares a compiled cloth surface for this subject.",
      ));
      return [];
    }
    return [(): ITextileReader => {
      // A staff is a rigid copy of its flag, so both models hold the same part.
      // @todo Waits for the compiler's record of a simulated surface to list the
      // parts it was built from. Then this name goes.
      const part: string = columns === 1 ? "line" : "panel";
      const track: ITake.ITextile = {
        subject,
        replaces: [subject, ...(staff === undefined ? [] : [staff])].map((each) => ({ subject: each, part })),
        topology: { indices: [], uvs: [] },
        status: "solved",
        frames: [],
        ...(sewn ? { material: playgroundTrousers.MATERIAL } : {}),
        ...(cordRadius === undefined ? {} : { shape: { type: "line" as const, radius: cordRadius } }),
      };
      return {
        track,
        sample(
          seconds: number,
          effects?: readonly IAutoMoviePerformanceReader.IEffect[],
        ): void {
          let sourceEffects = effects;
          if (sourceEffects === undefined) {
            const read = built.performance.read({ filmSecond: seconds });
            if (!read.success)
              throw new Error(read.errors.map((error) => error.reason).join("\n"));
            sourceEffects = read.value.effects;
          }
          const effect = findClothEffect(sourceEffects, subject);
          if (effect === undefined)
            throw new Error(`Missing compiled cloth surface for ${subject} at ${seconds} s.`);
          const { mesh, ...surface } = effect.surface;
          if (track.frames.length === 0)
            track.topology = { indices: mesh.indices, uvs: mesh.uvs };
          track.frames.push({ ...surface, mesh: { positions: mesh.positions, normals: mesh.normals } });
        },
      };
    }];
  });
  const value: ITextileSource = {
    record(): ITextileSampler {
      const bound: ITextileReader[] = readers.map((bind) => bind());
      return {
        tracks: bound.map(({ track }) => track),
        sample(
          seconds: number,
          effects?: readonly IAutoMoviePerformanceReader.IEffect[],
        ): void {
          for (const reader of bound) reader.sample(seconds, effects);
        },
      };
    },
  };
  return errors.length === 0
    ? { success: true, value, warnings }
    : { success: false, value, errors, warnings };
}

function findClothEffect(
  effects: readonly IAutoMoviePerformanceReader.IEffect[] | undefined,
  subject: string,
): Extract<IAutoMoviePerformanceReader.IEffect, { type: "cloth" }> | undefined {
  return effects?.find(
    (candidate): candidate is Extract<IAutoMoviePerformanceReader.IEffect, { type: "cloth" }> =>
      candidate.type === "cloth" && candidate.subject === subject,
  );
}

/** The prepared textiles, bound to new tracks for each recording. */
interface ITextileSource {
  record(): ITextileSampler;
}

/** One textile's track and the reader that appends its frames. */
interface ITextileReader {
  track: ITake.ITextile;
  sample(seconds: number, effects?: readonly IAutoMoviePerformanceReader.IEffect[]): void;
}

interface ITextileSampler {
  tracks: ITake.ITextile[];
  sample(seconds: number, effects?: readonly IAutoMoviePerformanceReader.IEffect[]): void;
}
