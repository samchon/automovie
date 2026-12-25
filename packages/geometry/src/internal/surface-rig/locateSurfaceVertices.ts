import type {
  IAutoMovieLocateSurfaceVertices,
  IAutoMovieSubdivisionParameter,
  IAutoMovieSurfaceCage,
  IAutoMovieSurfaceCoordinate,
  IAutoMovieSurfaceLocation,
  IAutoMovieSurfaceNetwork,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { readSurfaceFaceCoordinates } from "../mesh-sweep/readSurfaceFaceCoordinates";

/** Resolve incident-face addresses to stable network coordinates. */
export function locateSurfaceVertices(
  props: IAutoMovieLocateSurfaceVertices.IProps,
): IAutoMovieSurfaceLocation[] {
  const patches: IAutoMovieSurfaceNetwork.IPatch[] = props.network.patches;
  if (
    patches.length !== props.cage.patches.length ||
    patches.findIndex(
      (p: IAutoMovieSurfaceNetwork.IPatch, k: number): boolean =>
        p.name !== props.cage.patches[k]!.name,
    ) !== -1
  )
    throw new Error("the cage was not sampled from this network");
  return Array.from(
    props.parameters,
    (
      at: IAutoMovieSubdivisionParameter,
      index: number,
    ): IAutoMovieSurfaceLocation => {
      const corners: IAutoMovieSurfaceCage["corners"][number] =
        readSurfaceFaceCoordinates(props.cage, at.face, `vertex ${index}`);
      if (at.corner !== null)
        throw new Error(
          `vertex ${index} lies on face ${at.face}, which is not a quad`,
        );
      const { u, v }: typeof at = at;
      if (
        !Number.isFinite(u) ||
        u < 0 ||
        u > 1 ||
        !Number.isFinite(v) ||
        v < 0 ||
        v > 1
      )
        throw new Error(`vertex ${index} has face coordinates outside 0 to 1`);
      const w0: number = (1 - u) * (1 - v);
      const w1: number = u * (1 - v);
      const w2: number = u * v;
      const w3: number = (1 - u) * v;
      const coordinate: IAutoMovieSurfaceCoordinate = {
        patch: corners[0].patch,
        s: Math.min(
          1,
          w0 * corners[0].s +
            w1 * corners[1].s +
            w2 * corners[2].s +
            w3 * corners[3].s,
        ),
        t: Math.min(
          1,
          w0 * corners[0].t +
            w1 * corners[1].t +
            w2 * corners[2].t +
            w3 * corners[3].t,
        ),
      };
      const patch: IAutoMovieSurfaceNetwork.IPatch =
        patches[coordinate.patch]!;
      if (patch.type !== "sweep" && patch.type !== "transition")
        return { coordinate, name: patch.name, sweep: null };
      const rangeU: number = patch.u.end - patch.u.start,
        rangeV: number = patch.v.end - patch.v.start;
      const sweepU: number = patch.u.start + coordinate.t * rangeU,
        sweepV: number = patch.v.start + coordinate.s * rangeV;
      // Detects overflow of this code's own chart mapping, not an invalid
      // input, with each range tested before a zero coordinate meets it.
      if (
        overflowsBinary64(rangeU) ||
        overflowsBinary64(rangeV) ||
        overflowsBinary64(sweepU) ||
        overflowsBinary64(sweepV)
      )
        throw new Error(`vertex ${index} has an overflowed sweep coordinate`);
      return {
        coordinate,
        name: patch.name,
        sweep: { name: patch.sweep, u: sweepU, v: sweepV },
      };
    },
  );
}
