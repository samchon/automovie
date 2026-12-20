import { AutoMoviePhysicsSoftBody } from "@automovie/physics";
import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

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
):IAutoMovieResult<ITextileSource, IAutoMovieError> {
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  const readers = (built.textiles ?? []).flatMap(({ subject, soft }) => {
    if (soft === undefined) throw new Error(`No soft domain for ${subject}`);
    if ("type" in soft && soft.type !== "indexed-cloth") {
      errors.push(PlaygroundConstraintRefusal.finding(
        subject, "soft", soft.type,
        `The ${soft.type} declaration has no compiled surface for recording.`,
        "Supply the compiled particle domain for this take.",
      ));
      return [];
    }
    const staff = objects.find((object) => object.subject === subject)?.soft?.staff;
    const sewn: boolean = garments.some((garment) => garment.subject === subject);
    const columns ="lattice" in soft ? soft.lattice.columns : undefined;
    const cordRadius = columns === 1 ? soft.contact?.thickness : undefined;
    if (columns === 1 && cordRadius === undefined) {
      errors.push(PlaygroundConstraintRefusal.finding(
        subject, "soft.contact.thickness", cordRadius,
        `Soft cord ${subject} has no physical radius.`,
        "Supply a physical cord with a contact radius.",
      ));
      return [];
    }
    const prepared = built.performance.soft(subject);
    warnings.push(...(prepared.warnings ?? []));
    if (!prepared.success) errors.push(...prepared.errors);
    const read = prepared.value;
    if (read === null) return [];
    const project = AutoMoviePhysicsSoftBody.prepareSoftBodySurfaceGeometry(soft);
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
        sample(seconds: number): void {
          const step = Math.floor(seconds / soft.solver.fixedStepDuration);
          const { mesh, ...surface } = project({ positions: read(seconds), step });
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
        sample(seconds: number): void {
          for (const reader of bound) reader.sample(seconds);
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
  sample(seconds: number): void;
}

interface ITextileSampler {
  tracks: ITake.ITextile[];
  sample(seconds: number): void;
}
