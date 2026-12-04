import { AutoMovieEngineLoftChain, AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyCalibration, IAutoMovieHumanLegCrotchRoot, IAutoMovieHumanLimbRootStrip, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLegCrotchFillet } from "../../../generation/AutoMovieHumanLegCrotchFillet";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";
import { AutoMovieHumanLegVector } from "../../../generation/AutoMovieHumanLegVector";
import { AutoMovieHumanLimbRootStrip } from "../../../generation/AutoMovieHumanLimbRootStrip";

import { TRUNK_STEP } from "./TRUNK_STEP";
import { CORNER } from "./CORNER";
import { arcs } from "./arcs";
import { phases } from "./phases";

export function of(
  calibration: IAutoMovieHumanBodyCalibration,
  side: "left" | "right",
  sign: 1 | -1,
  centre: IAutoMovieHumanLegCrotchRoot.OfCentre,
): IAutoMovieHumanLegCrotchRoot.IRoot {
  const taken: IAutoMovieHumanLegCrotchRoot.IArcs = arcs(calibration, side);
  const trunk: IAutoMovieLoftChain = taken.trunk;
  const y: number = trunk.layers[0]!.y;
  const ringPhases: number[] = taken.arcs.flatMap(
    ([from, to]: [number, number]): number[] => phases(from, to),
  );

  // The trunk's rings a run down from its bottom ring: a negative run reads
  // the trunk above it, where it exists.
  const rows: Map<number, AutoMovieVector3Tuple[]> = new Map<
    number,
    AutoMovieVector3Tuple[]
  >();
  function row(run: number): AutoMovieVector3Tuple[] {
    let found: AutoMovieVector3Tuple[] | undefined = rows.get(run);
    if (found === undefined)
      rows.set(
        run,
        (found = AutoMovieEngineLoftChain.ring(
          trunk,
          y - run,
          ringPhases,
        ).map(
          (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
            p[0],
            p[1],
            sign * p[2],
          ],
        )),
      );
    return found;
  }
  const jets: IAutoMovieHumanLimbRootStrip.IJet[] = ringPhases.map(
    (_: number, i: number): IAutoMovieHumanLimbRootStrip.IJet =>
      AutoMovieHumanLimbRootStrip.edge(
        (run: number): AutoMovieVector3Tuple => row(run)[i]!,
        0,
        -TRUNK_STEP,
      ),
  );
  const here: AutoMovieVector3Tuple[] = jets.map(
    (j: IAutoMovieHumanLimbRootStrip.IJet): AutoMovieVector3Tuple => j.point,
  );
  const rates: AutoMovieVector3Tuple[] = jets.map(
    (j: IAutoMovieHumanLimbRootStrip.IJet): AutoMovieVector3Tuple => [
      -j.first[0],
      -j.first[1],
      -j.first[2],
    ],
  );
  const seconds: AutoMovieVector3Tuple[] = jets.map(
    (j: IAutoMovieHumanLimbRootStrip.IJet): AutoMovieVector3Tuple => j.second,
  );

  // Front pinch first: the front pinch stands ahead of the rear one.
  const forward: boolean = here[0]![0] >= here[here.length - 1]![0];
  function order<T>(list: T[]): T[] {
    return forward ? list : [...list].reverse();
  }
  const arc: AutoMovieVector3Tuple[] = order(here);
  let perimeter: number = AutoMovieEngineSolidVector.norm(
    AutoMovieHumanLegVector.sub(arc[0]!, arc[arc.length - 1]!),
  );
  for (let i: number = 1; i < arc.length; i++)
    perimeter += AutoMovieEngineSolidVector.norm(
      AutoMovieHumanLegVector.sub(arc[i]!, arc[i - 1]!),
    );
  const root: IAutoMovieHumanLegCrotchRoot.IRoot = {
    arc,
    rates: order(rates),
    seconds: order(seconds),
    y,
    centre,
    ring: { points: [], normals: [], rates: [], seconds: [], edges: [] },
    corner: (CORNER * perimeter) / AutoMovieHumanLegSampling.ORDER,
  };
  root.ring = AutoMovieHumanLegCrotchFillet.of(root);
  return root;
}
