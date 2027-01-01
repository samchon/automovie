import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const BEADED_BAR = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.7, 0], [0.92, 0], [1, 0, 0.08], [1, 0, 0.2], [0.95, 0, 0.26], [0.95, 0, 0.34], [1, 0, 0.4],
    [1, 1, -0.4], [0.95, 1, -0.34], [0.95, 1, -0.26], [1, 1, -0.2], [1, 1, -0.08], [0.92, 1], [0.7, 1],
  ],
});

/** Declare one bay of a triathlon transition rack on two A-frame ends. */
export function declareTransitionRackPart(input: {
  readonly length?: M;
  readonly height?: M;
  readonly barDiameter?: M;
  readonly legDiameter?: M;
  readonly spread?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"frame", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.5;
  const height = input.height ?? 0.8;
  const barDiameter = input.barDiameter ?? 0.05;
  const legDiameter = input.legDiameter ?? barDiameter;
  const spread = input.spread ?? 0.45;
  const massKg = input.massKg ?? 15;
  const frameColor = input.colors?.frame ?? "#9aa1a6";

  const barR = AutoMovieArchetypeMeasure.product([0.5, barDiameter]);
  const legR = AutoMovieArchetypeMeasure.product([0.5, legDiameter]);
  const axisY = AutoMovieArchetypeMeasure.difference(height, barR);
  const halfLen = AutoMovieArchetypeMeasure.product([0.5, length]);
  const footSpread = AutoMovieArchetypeMeasure.product([
    spread,
    AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(axisY, legR), axisY),
  ]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const barLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-1, halfLen]), outer: barR }, { y: halfLen, outer: barR }] },
      material: "steel", color: frameColor, weight: { type: "allocated" },
    },
    ports: { base: { frame: identity, accepts: "both" } },
    drawing: BEADED_BAR,
  });

  const framePorts: Record<string, import("@automovie/interface").IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    barMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, axisY, 0], [{ axis: "z", degrees: -90 }]), accepts: "support" },
  };
  const uses: Record<string, import("@automovie/interface").IAutoMoviePartUse> = {
    bar: AutoMovieArchetypePart.use(barLeaf),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    bar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "barMount"), AutoMovieArchetypePart.ref("bar", "base")),
  };
  for (const [end, xSign] of [["left", -1], ["right", 1]] as const) {
    const x = AutoMovieArchetypeMeasure.product([xSign, halfLen]);
    for (const [way, zSign] of [["front", 1], ["back", -1]] as const) {
      const name = `${end}_${way}`;
      framePorts[`${name}Mount`] = { frame: identity, accepts: "support" };
      uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "strut",
            radius: legR,
            round: true,
            from: { part: null, offset: { x, y: legR, z: AutoMovieArchetypeMeasure.product([zSign, footSpread]) } },
            to: { part: null, offset: { x, y: axisY, z: 0 } },
          },
          material: "steel", color: frameColor, weight: { type: "allocated" },
        },
        ports: { base: { frame: identity, accepts: "both" } },
      }));
      joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${name}Mount`), AutoMovieArchetypePart.ref(name, "base"));
    }
  }
  const barSite = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.turns([0, height, 0], []),
    width: length, depth: barDiameter,
  });
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { bar: barSite }));

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
    sites: { bar: AutoMovieArchetypePart.ref("frame", "bar") },
    totalKg: massKg,
  });
}
