import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort, IAutoMoviePartSurface } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
type M = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [M, M, M];
type Radius = M | { readonly from: M; readonly to: M };
/** Declare a pool cue from tapered bars along X with optional detached half. */
export function declareCuePart(input: {
  readonly butt?: M; readonly tip?: M; readonly length?: M; readonly buttLength?: M; readonly joint?: M; readonly collar?: M; readonly pin?: M; readonly taper?: M; readonly ferrule?: M; readonly leather?: M; readonly massKg?: M;
  readonly buttSize?: "standard" | "skinny" | "average"; readonly shaft?: "11.5mm" | "12mm" | "12.5mm" | "13mm"; readonly piece?: "whole" | "butt" | "shaft";
  readonly colors?: Readonly<Partial<Record<"butt" | "joint" | "pin" | "shaft" | "ferrule" | "tip", string>>>;
} = {}): IAutoMoviePartAssembly {
  const piece = input.piece ?? "whole";
  const colors = { butt: "#3b2414", joint: "#b9bcc2", pin: "#d5b45a", shaft: "#e8d8b8", ferrule: "#f3efe4", tip: "#3d5a86", ...input.colors };
  const length = input.length ?? 1.4732, buttLength = input.buttLength ?? 0.7366, joint = input.joint ?? 0.0213, collar = input.collar ?? 0.02, ferrule = input.ferrule ?? 0.025, leather = input.leather ?? 0.012;
  const buttDiameter = input.butt ?? (input.buttSize === "skinny" ? 0.030607 : input.buttSize === "average" ? 0.032893 : 0.03175);
  const tipDiameter = input.tip ?? ({ "11.5mm": 0.0115, "12mm": 0.012, "12.5mm": 0.0125, "13mm": 0.013 } as const)[input.shaft ?? "13mm"];
  const buttR = AutoMovieArchetypeMeasure.product([0.5, buttDiameter]);
  const neckR = AutoMovieArchetypeMeasure.product([0.5, joint]);
  const tipR = AutoMovieArchetypeMeasure.product([0.5, tipDiameter]);
  const boltR = AutoMovieArchetypeMeasure.product([0.5, input.pin ?? 0.01]);
  const centerY = buttR;
  const shaftLen = AutoMovieArchetypeMeasure.difference(length, buttLength);
  const massKg = input.massKg ?? (piece === "whole" ? 0.5528 : piece === "butt" ? 0.43 : 0.144);
  const bar = (from: Point, to: Point, radius: Radius, material: string, color: string) => {
    const leaf = AutoMovieArchetypeBar.between({ matter: { material, color, weight: { type: "allocated" } }, from, to, radius });
    return leaf;
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {};
  const add = (name: string, leaf: ReturnType<typeof bar>) => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref(name, "base"));
  };
  if (piece !== "shaft") {
    add("butt", bar([AutoMovieArchetypeMeasure.product([-1, buttLength]), centerY, 0], [0, centerY, 0], { from: buttR, to: neckR }, "wood", colors.butt));
    add("buttCollar", bar([AutoMovieArchetypeMeasure.product([-1, collar]), centerY, 0], [0, centerY, 0], neckR, "steel", colors.joint));
    add("pinPart", bar([0, centerY, 0], [collar, centerY, 0], boltR, "steel", colors.pin));
  }
  if (piece !== "butt") {
    add("shaftPart", bar([0, centerY, 0], [shaftLen, centerY, 0], { from: neckR, to: tipR }, "wood", colors.shaft));
    const ferruleAt = AutoMovieArchetypeMeasure.difference(shaftLen, AutoMovieArchetypeMeasure.sum([ferrule, leather]));
    const tipAt = AutoMovieArchetypeMeasure.difference(shaftLen, leather);
    add("ferrulePart", bar([ferruleAt, centerY, 0], [tipAt, centerY, 0], tipR, "plastic", colors.ferrule));
    add("tipPart", bar([tipAt, centerY, 0], [shaftLen, centerY, 0], tipR, "leather", colors.tip));
  }
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" } };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>> = {};
  if (piece !== "shaft") {
    const mid = AutoMovieArchetypeMeasure.difference(0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([buttLength, collar])]));
    const site = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([mid, centerY, 0], [0, 0, 1], [1, 0, 0]), length: AutoMovieArchetypeMeasure.difference(buttLength, collar), radius: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([buttR, neckR])]) });
    sites.buttGrip = site; ports.buttGrip = { frame: site.frame, accepts: "support" };
  }
  if (piece !== "butt") {
    const span = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(shaftLen, ferrule), collar);
    const site = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, span]), centerY, 0], [0, 0, 1], [1, 0, 0]), length: span, radius: tipR });
    sites.shaftGrip = site; ports.shaftGrip = { frame: site.frame, accepts: "support" };
    const tip = AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([shaftLen, centerY, 0], [1, 0, 0], [0, 0, 1]), radius: tipR });
    sites.tip = tip; ports.tip = { frame: tip.frame, accepts: "support" };
  }
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), ...uses }, joins, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("frame", name)])) }, sites: Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("frame", name)])), totalKg: massKg });
}


