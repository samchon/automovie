import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IAutoMovieConstructionProfileBody } from "../../geometry/construction/IAutoMovieConstructionProfileBody";
import { AutoMovieGeometrySolidMeshWrite } from "../../geometry/solid/AutoMovieGeometrySolidMeshWrite";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

/**
 * Put the ring from which a profile closes to its tip beyond every cut.
 *
 * A tip is a point and no row of a grid, so the faces end at a ring before it
 * and a fan joins that ring with the tip. Where a cut enters the fan, a new ring
 * stands halfway between the tip and the nearest cut, as
 * `extendConstructionPoleGrid` does it for a loft. The faces draw what lies
 * before it, with their cuts, and the old ring stays as one of their rows.
 *
 * A cut that reaches the tip itself leaves no room for a ring, and the end
 * stays as it is.
 */
export function extendProfilePole(
  body: IAutoMovieSolidBody.IBody,
  end: IAutoMovieConstructionProfileBody.IEnd,
  report: (
    node: string,
    contract: string,
    detail: string,
    findings?: IAutoMovieConstructionDiagnostic["findings"],
  ) => void,
): void {
  const { station: tip, regular } = end;
  const faces: IAutoMovieSolidBody.IFace[] = [
    ...new Set(end.checks.map(({ face }) => face)),
  ].map((face) => body.faces[face]!);
  // Lengths along the axis, counted from the tip.
  let nearest: number = Infinity;
  for (const face of faces)
    for (const cycle of face.cycles)
      for (const [at] of cycle.chart)
        nearest = Math.min(nearest, regular > tip ? at - tip : tip - at);
  if (nearest <= 0 || nearest > Math.abs(regular - tip)) return;
  const station: number = regular > tip ? tip + nearest / 2 : tip - nearest / 2;
  if (station === tip) return;

  // A patch may have taken the ring of a face away with the tip. Then its cuts
  // alone bound the face, and only its rows go on.
  const whole: boolean = end.checks.every(({ face, from }) =>
    body.faces[face]!.meshLoops?.some((loop) =>
      loop.vertices.some((id, k) => id === from && loop.chart[k]![0] === regular),
    ),
  );
  if (whole) {
    const phases: Map<number, number> = new Map();
    const moved: Map<number, number> = new Map();
    for (const { face, from } of end.checks) {
      const { surface } = body.faces[face]!;
      const phase: number = body.mesh.coordinates[3 * from + 2]!;
      const point = surface.point?.(station, phase);
      if (point === undefined || !point.success) {
        report(
          surface.name,
          "profile pole",
          "The surface gives no point between the tip and its nearest cut.",
          point?.errors,
        );
        return;
      }
      phases.set(from, phase);
      moved.set(
        from,
        AutoMovieGeometrySolidMeshWrite.vertex(
          body.mesh,
          point.value,
          AutoMovieGeometrySolidMeshWrite.owner(body.mesh, surface),
          station,
          phase,
        ),
      );
    }
    for (const face of faces)
      face.meshLoops = face.meshLoops!.map((loop) => moveRing(loop, moved, regular, station));
    end.vertices = end.vertices.map((id) => moved.get(id)!);
    end.checks = end.checks.map((arc) => ({
      ...arc,
      from: moved.get(arc.from)!,
      to: moved.get(arc.to)!,
    }));
  }
  for (const face of faces)
    face.stations = regular > tip ? [station, ...face.stations] : [...face.stations, station];
  end.regular = station;
}

/**
 * Lead a boundary round the new ring. Where the boundary comes to the old ring
 * along a side of the face, the old vertex stays on that side.
 */
function moveRing(
  loop: IAutoMovieSolidMesh.ILoop,
  moved: ReadonlyMap<number, number>,
  regular: number,
  station: number,
): IAutoMovieSolidMesh.ILoop {
  const count: number = loop.vertices.length;
  const vertices: number[] = [];
  const chart: IAutoMovieSolidMesh.ILoop["chart"] = [];
  const onRing = (k: number): boolean =>
    moved.has(loop.vertices[k]!) && loop.chart[k]![0] === regular;
  for (let k: number = 0; k < count; ++k) {
    const id: number = loop.vertices[k]!;
    const at: [number, number] = loop.chart[k]!;
    const stay = (): void => {
      vertices.push(id);
      chart.push(at);
    };
    if (!onRing(k)) {
      stay();
      continue;
    }
    if (!onRing((k + count - 1) % count)) stay();
    vertices.push(moved.get(id)!);
    chart.push([station, at[1]]);
    if (!onRing((k + 1) % count)) stay();
  }
  return { ...loop, vertices, chart };
}
