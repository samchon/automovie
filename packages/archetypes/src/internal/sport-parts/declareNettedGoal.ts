import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { placedPort } from "../part-templates/placedPort";

/** Hang each measured net by its hems. Without a measurement the frame carries rigid panels. */
export function declareNettedGoal(
  frame: {
    readonly solids: Readonly<Record<string, IStandingBodies.Solid>>;
    readonly sites: Readonly<Record<string, IStandingBodies.ISite>>;
    readonly totalKg: IStandingBodies.Measure;
    readonly rig?: IStandingBodies["rig"];
    /** Rigid net panels by stopping solid. Each section joins two of the corners. */
    readonly netting?: {
      readonly twine: IStandingBodies.Measure;
      readonly across: { pitch: number } | { gaps: number };
      readonly down: { pitch: number } | { gaps: number };
      readonly panels: Readonly<Record<string, readonly [
        IStandingBodies.Point, IStandingBodies.Point, IStandingBodies.Point, IStandingBodies.Point,
      ]>>;
    };
  },
  net?: {
    readonly mesh: AutoMovieArchetypeFieldGoal.IMesh;
    readonly pitch: number;
    readonly twine: IStandingBodies.Measure;
    readonly panels: Readonly<Record<string, {
      readonly along: "y" | "z";
      /** From the panel's axes back to those of the goal. */
      readonly undo?: IStandingBodies.IPlace["turn"];
      /** Points on the panel in its own frame, one per supporting edge. */
      readonly hems: Readonly<Record<string, IStandingBodies.Point>>;
    }>>;
  },
): IAutoMoviePartAssembly {
  const { solids, sites, totalKg, rig } = frame;
  const fixed: Record<string, IStandingBodies.Solid> = net === undefined ? { ...solids } : Object.fromEntries(
    Object.entries(solids).filter(([name]) => net.panels[name] === undefined),
  );
  if (net === undefined && frame.netting !== undefined) {
    const { twine, across, down, panels } = frame.netting;
    const point = ([x, y, z]: IStandingBodies.Point) => ({ x, y, z });
    for (const [name, [a, b, c, d]] of Object.entries(panels)) {
      const panel = solids[name]!;
      fixed[name] = { ...panel, opacity: 0 };
      fixed[`${name}Strings`] = {
        material: panel.material,
        color: panel.color,
        weight: { type: "drawing" },
        shape: {
          type: "pattern",
          rule: {
            type: "strings", width: twine, depth: twine,
            panel: { sections: [[point(a), point(b)], [point(c), point(d)]] },
            families: [
              { along: { x: 0, y: 1 }, ...across },
              { along: { x: 1, y: 0 }, ...down },
            ],
          },
        },
      };
    }
  }
  const goal = declareStandingBodies({
    base: "goal",
    bodies: { goal: { solids: fixed, sites } },
    totalKg,
    rig,
  });
  if (net === undefined) return goal;
  const { mesh, twine, panels } = net;
  const clear = { operator: "-", left: 1, right: { operator: "/", left: twine, right: net.pitch } } as const;
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  for (const [name, { along, undo, hems }] of Object.entries(panels)) {
    const { shape, color, material } = solids[name]!;
    const ports = Object.fromEntries(Object.entries(hems).map(([hem, at]) => {
      joins[`${name}/${hem}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("goal", hem), AutoMovieArchetypePart.ref(name, hem));
      return [hem, placedPort({ at, turn: undo, accepts: "base" })];
    }));
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape, color, material,
        // All four panels are one twine thick. Their mass is weight per unit face area.
        weight: { type: "density", kgPerM3: { operator: "/", left: mesh.weight, right: twine } },
      },
      ports,
      yields: {
        type: "sheet", along, fabric: mesh.fabric, source: mesh.source,
        open: { operator: "*", left: clear, right: clear },
      },
    }));
  }
  return { ...goal, uses: { ...goal.uses, ...uses }, joins: { ...goal.joins, ...joins } };
}
