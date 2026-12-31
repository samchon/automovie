import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a skateboard as a deck, two trucks and four wheels with stance sites. */
export function declareSkateboardPart(input: { readonly model?: "7.75x31.75" | "8.5x33.5"; readonly length?: M; readonly width?: M; readonly wheelbase?: M; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"deck" | "trucks" | "wheels", string>>> } = {}): IAutoMoviePartAssembly {
  const models = { "7.75x31.75": { width: 7.75 * 0.0254, length: 31.75 * 0.0254, wheelbase: 14 * 0.0254 }, "8.5x33.5": { width: 8.5 * 0.0254, length: 33.5 * 0.0254, wheelbase: 15 * 0.0254 } } as const;
  const stock = models[input.model ?? "7.75x31.75"];
  const length = input.length ?? stock.length, width = input.width ?? stock.width, wheelbase = input.wheelbase ?? stock.wheelbase, massKg = input.massKg ?? 3;
  const colors = { deck: "#c8a77a", trucks: "#9aa1a8", wheels: "#f2efe6", ...input.colors };
  const wheelDia = 0.054, deckThick = 0.011, truckH = 0.055;
  const deck = AutoMovieArchetypeBlock.part({ matter: { material: "wood", color: colors.deck, weight: { type: "allocated" } }, width, height: deckThick, depth: length });
  const truck = () => AutoMovieArchetypeBlock.part({ matter: { material: "aluminium", color: colors.trucks, weight: { type: "allocated" } }, width: AutoMovieArchetypeMeasure.product([0.5, width]), height: truckH, depth: 0.08 });
  const wheel = () => AutoMovieArchetypeBlock.part({ matter: { material: "rubber", color: colors.wheels, weight: { type: "allocated" } }, width: 0.045, height: wheelDia, depth: wheelDia });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const deckAt = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([wheelDia, truckH]), 0], []);
  const frontZ = AutoMovieArchetypeMeasure.product([-0.5, wheelbase]);
  const rearZ = AutoMovieArchetypeMeasure.product([0.5, wheelbase]);
  const frontTruckAt = AutoMovieArchetypeLocalFrame.turns([0, wheelDia, frontZ], []);
  const rearTruckAt = AutoMovieArchetypeLocalFrame.turns([0, wheelDia, rearZ], []);
  const xWheel = AutoMovieArchetypeMeasure.product([0.5, width]);
  const wheelAt = (x: M, z: M) => AutoMovieArchetypeLocalFrame.turns([x, 0, z], []);
  const topY = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.sum([wheelDia, truckH]), deckThick]);
  const top = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, topY, 0], []), width, depth: length });
  const frontStance = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, topY, frontZ], []), width, depth: 0.08 });
  const rearStance = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, topY, rearZ], []), width, depth: 0.08 });
  const tailStance = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, topY, AutoMovieArchetypeMeasure.product([0.4, length])], []), width, depth: 0.1 });
  const nose = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, topY, AutoMovieArchetypeMeasure.product([-0.5, length])], [0, 1, 0], [1, 0, 0]) });
  const tail = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, topY, AutoMovieArchetypeMeasure.product([0.5, length])], [0, 1, 0], [1, 0, 0]) });
  const sites = { top, frontStance, rearStance, tailStance, nose, tail };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, deckAt: { frame: deckAt, accepts: "base" }, frontTruckAt: { frame: frontTruckAt, accepts: "base" }, rearTruckAt: { frame: rearTruckAt, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = { deck: AutoMovieArchetypePart.use(deck), frontTruck: AutoMovieArchetypePart.use(truck()), rearTruck: AutoMovieArchetypePart.use(truck()) };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = { deck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "deckAt"), AutoMovieArchetypePart.ref("deck", "base")), frontTruck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "frontTruckAt"), AutoMovieArchetypePart.ref("frontTruck", "base")), rearTruck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rearTruckAt"), AutoMovieArchetypePart.ref("rearTruck", "base")) };
  const negXWheel = AutoMovieArchetypeMeasure.difference(0, xWheel);
  const wheels = [["frontLeft", negXWheel, frontZ], ["frontRight", xWheel, frontZ], ["rearLeft", negXWheel, rearZ], ["rearRight", xWheel, rearZ]] as const;
  for (const [name, x, z] of wheels) {
    const key = `${name}Wheel`; const mount = `${key}Mount`;
    ports[mount] = { frame: wheelAt(x, z), accepts: "base" };
    uses[key] = AutoMovieArchetypePart.use(wheel());
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", mount), AutoMovieArchetypePart.ref(key, "base"));
  }
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), ...uses }, joins, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}

