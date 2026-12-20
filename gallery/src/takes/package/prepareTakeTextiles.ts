import { AutoMoviePhysicsSoftBody } from "@automovie/physics";
import type {
  IAutoMovieError,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
  IAutoMovieSoftBodySurface,
} from "@automovie/interface";

import { PlaygroundConstraintRefusal } from "../../playground/package/PlaygroundConstraintRefusal";
import type { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { playgroundTrousers } from "../../playground/package/playgroundTrousers";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { ITake } from "../structures/ITake";

/**
 * Prepare each admitted native textile once, then bind a new set of tracks to
 * the frame grid of each recording.
 */
export function prepareTakeTextiles(
  built: PlaygroundPerformance.IBuilt,
  objects: readonly IPlaygroundComposition.IObject[],
  garments: readonly IPlaygroundComposition.IGarment[],
): IAutoMovieResult<ITextileSource, IAutoMovieError> {
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  const readers = (built.textiles ?? []).flatMap(({ id: subject, soft }) => {
    if (soft === undefined) throw new Error(`No soft domain for ${subject}`);
    const domain = soft.type === "clothFollow" ? soft.cloth : soft;
    if (domain.type !== "indexed-cloth" && domain.type !== "lattice") {
      errors.push(PlaygroundConstraintRefusal.finding(
        subject, "soft", domain.type,
        `The ${domain.type} declaration has no compiled surface for recording.`,
        "Supply the compiled particle domain for this take.",
      ));
      return [];
    }
    const staff = objects.find((object) => object.subject === subject)?.soft?.staff;
    const sewn: boolean = garments.some((garment) => garment.subject === subject);
    const columns = domain.type === "lattice" ? domain.lattice.columns : undefined;
    const cordRadius = columns === 1 ? domain.contact?.thickness : undefined;
    if (columns === 1 && cordRadius === undefined) {
      errors.push(PlaygroundConstraintRefusal.finding(
        subject, "soft.contact.thickness", cordRadius,
        `Soft cord ${subject} has no physical radius.`,
        "Supply a physical cord with a contact radius.",
      ));
      return [];
    }
    const probe = built.performance.soft(subject, { filmSecond: built.performance.interval.start });
    warnings.push(...(probe.warnings ?? []));
    if (!probe.success) {
      errors.push(...probe.errors);
      return [];
    }
    const project = AutoMoviePhysicsSoftBody.prepareSoftBodySurfaceGeometry(domain);
    return [(): ITextileReader => {
      const track: ITake.ITextile = {
        subject,
        part: columns === 1 ? "line" : "panel",
        topology: { indices: [], uvs: [] },
        status: "solved",
        frames: [],
        ...(sewn ? { finish: playgroundTrousers.FINISH } : {}),
        ...(staff === undefined ? {} : { staff }),
        ...(cordRadius === undefined ? {} : { cordRadius }),
      };
      return {
        track,
        sample(
          seconds: number,
          effects?: readonly IAutoMoviePerformanceReader.IEffect[],
        ): void {
          const effect = effects?.find(
            (candidate): candidate is Extract<IAutoMoviePerformanceReader.IEffect, { type: "cloth" }> =>
              candidate.type === "cloth" && candidate.subject === subject,
          );
          let resolved: IAutoMovieSoftBodySurface;
          if (effect !== undefined) resolved = effect.surface;
          else {
            const positions = built.performance.soft(subject, { filmSecond: seconds });
            if (!positions.success)
              throw new Error(positions.errors.map((error) => error.reason).join("\n"));
            const step = Math.floor(seconds / domain.solver.fixedStepDuration);
            resolved = project({ positions: [...positions.value], step });
          }
          const { mesh, ...surface } = resolved;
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
