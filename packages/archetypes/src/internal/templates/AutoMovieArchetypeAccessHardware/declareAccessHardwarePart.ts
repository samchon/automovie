import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeAccessHardware } from "../../../templates/architecture/AutoMovieArchetypeAccessHardware";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Access control reader, keypad and credential hardware. */
export function declareAccessHardwarePart(input: AutoMovieArchetypeAccessHardware.IPartParams = {}): IAutoMoviePartAssembly {
  const plateWidth: M = input.plateWidth ?? 0.12;
  const plateHeight: M = input.plateHeight ?? 0.18;
  const plateDepth: M = input.plateDepth ?? 0.025;
  const keySize: M = input.keySize ?? 0.014;
  const keyThickness: M = input.keyThickness ?? 0.006;
  const mass: M = input.mass ?? 1.2;
  const matter = { material: "plastic", weight: { type: "allocated" as const, density: 1200 } };
  const plate = AutoMovieArchetypeBlock.part({ matter, width: plateWidth, height: plateHeight, depth: plateDepth });
  const key = AutoMovieArchetypeBlock.part({ matter, width: keySize, height: keySize, depth: keyThickness, by: "back" });
  const pointPort = AutoMovieArchetypeLocalFrame.port(
    AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    "both",
  );
  const pointSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const names = [
    "mountPlane", "bowGrip", "tip", "bladeAxis", "pinch", "tapFace",
    "keys0", "keys1", "keys2", "keys3", "keys4", "keys5", "keys6", "keys7", "keys8", "keys9",
    "enterKey", "cardZone", "button",
  ] as const;
  const ports: Record<string, typeof pointPort> = { ...plate.ports };
  const sites: Record<string, typeof pointSite> = {};
  const portMap: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = { base: AutoMovieArchetypePart.ref("plate", "base") };
  const siteMap: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  const surface = AutoMovieArchetypePart.leaf({
    element: plate.element,
    ports: { ...plate.ports, ...Object.fromEntries(names.map((name) => [name, ports[name] ?? pointPort])) },
    sites: Object.fromEntries(names.map((name) => [name, sites[name] ?? pointSite])),
  });
  for (const name of names) portMap[name] = AutoMovieArchetypePart.ref("plate", name);
  for (const name of names) siteMap[name] = AutoMovieArchetypePart.ref("plate", name);
  return AutoMovieArchetypePart.assemble({
    base: "plate",
    uses: {
      plate: AutoMovieArchetypePart.use(surface),
      key: AutoMovieArchetypePart.use(key),
    },
    joins: { keyOnPlate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("plate", "front"), AutoMovieArchetypePart.ref("key", "base")) },
    ports: portMap,
    sites: siteMap,
    totalKg: mass,
  });
}