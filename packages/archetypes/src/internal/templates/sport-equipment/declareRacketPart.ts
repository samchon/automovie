import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a racket as a handle, throat and string-bed plate with contact sites. */
export function declareRacketPart(input: { readonly kind?: "tennis" | "badminton" | "squash" | "tableTennis" | "padel"; readonly length?: M; readonly headWidth?: M; readonly headLength?: M; readonly handleLength?: M; readonly thickness?: M; readonly gripDiameter?: M; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"handle" | "frame" | "strings" | "throat" | "rubber" | "core", string>>> } = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "tennis";
  const stock = { tennis: { length: 0.685, headWidth: 0.26, headLength: 0.32, handleLength: 0.185, thickness: 0.024, gripDiameter: 0.032, mass: 0.3 }, badminton: { length: 0.67, headWidth: 0.23, headLength: 0.28, handleLength: 0.2, thickness: 0.008, gripDiameter: 0.025, mass: 0.09 }, squash: { length: 0.68, headWidth: 0.205, headLength: 0.265, handleLength: 0.19, thickness: 0.02, gripDiameter: 0.032, mass: 0.165 }, tableTennis: { length: 0.26, headWidth: 0.15, headLength: 0.16, handleLength: 0.1, thickness: 0.01, gripDiameter: 0.026, mass: 0.17 }, padel: { length: 0.45, headWidth: 0.26, headLength: 0.27, handleLength: 0.14, thickness: 0.038, gripDiameter: 0.032, mass: 0.36 } }[kind];
  const length = input.length ?? stock.length, headWidth = input.headWidth ?? stock.headWidth, headLength = input.headLength ?? stock.headLength, handleLength = input.handleLength ?? stock.handleLength, thickness = input.thickness ?? stock.thickness, gripDiameter = input.gripDiameter ?? stock.gripDiameter, massKg = input.massKg ?? stock.mass;
  const colors = { handle: "#1d1d1d", frame: "#2b5797", strings: "#f2f2f2", throat: "#888888", rubber: "#b3261e", core: "#8a5a2b", ...input.colors };
  const gripR = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const handle = AutoMovieArchetypeBar.straight({ matter: { material: "composite", color: colors.handle, weight: { type: "allocated" } }, length: handleLength, radius: gripR });
  const head = AutoMovieArchetypePlate.part({ matter: { material: "composite", color: kind === "padel" ? colors.core : colors.frame, weight: { type: "allocated" } }, outline: AutoMovieArchetypeOutline.oval({ width: headWidth, height: headLength }), thickness });
  const throatX = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(headWidth, gripDiameter)]);
  const throatY = AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([0.5, headLength]));
  const throat = AutoMovieArchetypeBar.between({ matter: { material: "composite", color: colors.throat, weight: { type: "allocated" } }, from: [0, handleLength, 0], to: [0, throatY, 0], radius: gripR });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const headAt = AutoMovieArchetypeLocalFrame.turns([0, throatY, AutoMovieArchetypeMeasure.product([-0.5, thickness])], []);
  const grip = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0], [0, 0, -1], [0, 1, 0]), length: handleLength, radius: gripR });
  const face = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, throatY, AutoMovieArchetypeMeasure.product([0.5, thickness])], [0, 0, 1], [1, 0, 0]), width: headWidth, depth: headLength });
  const sweet = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, throatY, AutoMovieArchetypeMeasure.product([0.5, thickness])], [0, 0, 1], [1, 0, 0]) });
  const throatSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([throatX, throatY, 0], [0, 0, -1], [1, 0, 0]) });
  const sites = { grip, face, sweetSpot: sweet, throat: throatSite };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, handleMount: { frame: identity, accepts: "base" }, headMount: { frame: headAt, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), handle: AutoMovieArchetypePart.use(handle), head: AutoMovieArchetypePart.use(head), throat: AutoMovieArchetypePart.use(throat) }, joins: { handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")), head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "headMount"), AutoMovieArchetypePart.ref("head", "base")), throat: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("throat", "base")) }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}
