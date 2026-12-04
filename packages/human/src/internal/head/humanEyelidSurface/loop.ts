import type { AutoMovieVector3Tuple, IAutoMovieHumanApertureEdge, IAutoMovieHumanConstructionPath, IAutoMovieHumanEyelid, IAutoMovieHumanEyelidSurface, IAutoMovieHumanLoftMesh } from "@automovie/interface";
import { AutoMovieHumanApertureConstruction } from "../../../generation/AutoMovieHumanApertureConstruction";
import { AutoMovieHumanEyelid } from "../../../generation/AutoMovieHumanEyelid";
import { AutoMovieHumanEyelidProfile } from "../../../generation/AutoMovieHumanEyelidProfile";

export function loop(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  lid: IAutoMovieHumanEyelid.ILid,
  ring: readonly number[],
  slopes: readonly AutoMovieVector3Tuple[],
  emit: IAutoMovieHumanEyelidSurface.LoopEmit,
): IAutoMovieHumanConstructionPath[] {
  const rows: Map<number, number[]> = new Map();
  const forward: AutoMovieVector3Tuple = lid.globe.forward;
  const readProfile: AutoMovieHumanEyelidProfile.IProfile =
    AutoMovieHumanEyelidProfile.prepareProfile(lid.globe);
  ring.forEach((u: number, i: number): void => {
    const p: AutoMovieVector3Tuple = mesh.positions.slice(
      3 * u,
      3 * u + 3,
    ) as AutoMovieVector3Tuple;
    const sample: IAutoMovieHumanEyelid.ISample = { ...lid.samples[i]! };
    const delta: AutoMovieVector3Tuple = AutoMovieHumanEyelid.sub(
      p,
      sample.contact,
    );
    const across: AutoMovieVector3Tuple = AutoMovieHumanEyelid.sub(
      delta,
      AutoMovieHumanEyelid.scale(
        forward,
        AutoMovieHumanEyelid.dot(delta, forward),
      ),
    );
    const band: number = Math.hypot(...across);
    sample.outward = AutoMovieHumanEyelid.normalize(across);
    const slope: AutoMovieVector3Tuple = slopes[i]!;
    const planar: number = AutoMovieHumanEyelid.dot(slope, sample.outward);
    // The profile divides by the band beyond the anterior edge's offset.
    if (band === AutoMovieHumanEyelid.rule.offset)
      throw new Error(`Lid band leaves no anterior surface ${lid.name}`);
    const profile: AutoMovieVector3Tuple[] =
      readProfile(sample, band, {
        x:
          AutoMovieHumanEyelid.dot(p, forward) -
          AutoMovieHumanEyelid.dot(lid.globe.centre, forward),
        k:
          Math.abs(planar) > 1e-6
            ? AutoMovieHumanEyelid.dot(slope, forward) / planar
            : 0,
      });
    const column: number[] = [u];
    for (const point of profile) {
      column.push(mesh.positions.length / 3);
      mesh.positions.push(...point);
    }
    rows.set(u, column);
  });
  const open: IAutoMovieHumanApertureEdge[] = ring.map(
    (u: number, i: number): IAutoMovieHumanApertureEdge => ({
      u,
      v: ring[(i + 1) % ring.length]!,
      inside: -1,
      name: lid.name,
    }),
  );
  for (const edge of open) {
    const u: number[] = rows.get(edge.u)!;
    const v: number[] = rows.get(edge.v)!;
    for (let r: number = 0; r + 1 < u.length; r++)
      emit(edge.name, v[r]!, u[r]!, u[r + 1]!, v[r]!, u[r + 1]!, v[r + 1]!);
  }
  return AutoMovieHumanApertureConstruction.generate(
    mesh,
    lid.name,
    open,
    rows,
  );
}
