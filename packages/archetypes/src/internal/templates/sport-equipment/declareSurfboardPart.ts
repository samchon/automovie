import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a surfboard as a deck block with optional fins and rider contact sites. */
export function declareSurfboardPart(input: { readonly model?: string; readonly fins?: "none" | "single" | "side" | "thruster"; readonly length?: M; readonly width?: M; readonly thickness?: M; readonly massKg?: M; readonly finHeight?: M; readonly finInset?: M; readonly finBase?: M; readonly finThickness?: M; readonly finMass?: M; readonly palmAhead?: M; readonly palmSpacing?: M; readonly trunkLength?: M; readonly palmWidth?: M; readonly palmLength?: M; readonly frontFoot?: M; readonly rearFoot?: M; readonly footLength?: M; readonly colors?: Readonly<Partial<Record<"board" | "fins", string>>> } = {}): IAutoMoviePartAssembly {
  const fins = input.fins ?? "single";
  const length = input.length ?? 2, width = input.width ?? 0.55, thickness = input.thickness ?? 0.07, massKg = input.massKg ?? 3;
  const finHeight = input.finHeight ?? 0.12, finInset = input.finInset ?? 0.1, finBase = input.finBase ?? 0.1, finThickness = input.finThickness ?? 0.008, finMass = input.finMass ?? 0.07;
  const palmAhead = input.palmAhead ?? 0.3, palmSpacing = input.palmSpacing ?? 0.3, trunkLength = input.trunkLength ?? 0.56, palmWidth = input.palmWidth ?? 0.09, palmLength = input.palmLength ?? 0.17, frontFoot = input.frontFoot ?? 0.36, rearFoot = input.rearFoot ?? 0.36, footLength = input.footLength ?? 0.24;
  const colors = { board: "#045642", fins: "#970329", ...input.colors };
  const board = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.board, weight: { type: "measured", kg: massKg } }, width, height: thickness, depth: length });
  const fin = () => AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.fins, weight: { type: "measured", kg: finMass } }, width: finThickness, height: finHeight, depth: finBase });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const finsCount = fins === "none" ? 0 : fins === "single" ? 1 : fins === "side" ? 2 : 3;
  const tailZ = AutoMovieArchetypeMeasure.product([0.5, length]);
  const finMounts = [] as { key: string; frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.turns> }[];
  if (finsCount === 1 || finsCount === 3) finMounts.push({ key: "finMiddle", frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(0, finHeight), AutoMovieArchetypeMeasure.difference(tailZ, finInset)], []) });
  if (finsCount === 2) {
    const sideX = AutoMovieArchetypeMeasure.product([0.35, width]);
    finMounts.push({ key: "finLeft", frame: AutoMovieArchetypeLocalFrame.turns([sideX, AutoMovieArchetypeMeasure.difference(0, finHeight), AutoMovieArchetypeMeasure.difference(tailZ, finInset)], []) });
    finMounts.push({ key: "finRight", frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.difference(0, sideX), AutoMovieArchetypeMeasure.difference(0, finHeight), AutoMovieArchetypeMeasure.difference(tailZ, finInset)], []) });
  }
  if (finsCount === 3) {
    const sideX = AutoMovieArchetypeMeasure.product([0.35, width]);
    const sideZ = AutoMovieArchetypeMeasure.difference(tailZ, AutoMovieArchetypeMeasure.sum([finInset, 0.24]));
    finMounts.push({ key: "finLeft", frame: AutoMovieArchetypeLocalFrame.turns([sideX, AutoMovieArchetypeMeasure.difference(0, finHeight), sideZ], []) });
    finMounts.push({ key: "finRight", frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.difference(0, sideX), AutoMovieArchetypeMeasure.difference(0, finHeight), sideZ], []) });
  }
  const topY = thickness;
  const top = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, topY, 0], []), width, depth: length });
  const rail = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, thickness]), 0], [0, 0, 1], [1, 0, 0]), length });
  const leftRail = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.product([0.5, thickness]), 0], [1, 0, 0], [0, 0, 1]), length });
  const rightRail = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-0.5, width]), AutoMovieArchetypeMeasure.product([0.5, thickness]), 0], [-1, 0, 0], [0, 0, 1]), length });
  const prone = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, topY, AutoMovieArchetypeMeasure.product([0.5, length])], []), width, depth: trunkLength });
  const leftPush = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([0.5, palmSpacing]), topY, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, length]), palmAhead)], []), width: palmWidth, depth: palmLength });
  const rightPush = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-0.5, palmSpacing]), topY, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, length]), palmAhead)], []), width: palmWidth, depth: palmLength });
  const frontStance = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, topY, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, length]), frontFoot)], []), width, depth: footLength });
  const rearStance = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, topY, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, length]), rearFoot])], []), width, depth: footLength });
  const sites = { top, rail, leftRail, rightRail, prone, leftPush, rightPush, frontStance, rearStance };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, boardMount: { frame: identity, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  for (const { key, frame } of finMounts) ports[`${key}Mount`] = { frame, accepts: "base" };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = { board: AutoMovieArchetypePart.use(board) };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = { board: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "boardMount"), AutoMovieArchetypePart.ref("board", "base")) };
  for (const { key } of finMounts) {
    uses[key] = AutoMovieArchetypePart.use(fin());
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${key}Mount`), AutoMovieArchetypePart.ref(key, "base"));
  }
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), ...uses }, joins, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) });
}

