import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeViolinBow } from "../../../templates/music/AutoMovieArchetypeViolinBow";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const WOOD = AutoMovieArchetypeMatter.weighed("wood");
const EBONY = AutoMovieArchetypeMatter.weighed("ebony");
const FABRIC = AutoMovieArchetypeMatter.weighed("fabric");

/** A violin bow along `+X` from its frog at the origin's end, its hair at height zero. */
export function declareViolinBowPart(params: AutoMovieArchetypeViolinBow.IPartParams = {}): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? 0.745;
  const hair: Measure = params.hair ?? 0.649;
  const head: Measure = params.head ?? 0.023;
  const radius: Measure = params.radius ?? 0.004;
  const grip: Measure = params.grip ?? 0.042;
  const frogWidth: Measure = params.frogWidth ?? 0.038;
  const frogDepth: Measure = params.frogDepth ?? 0.013;
  const tipWidth: Measure = params.tipWidth ?? 0.01;
  const ribbonThickness: Measure = params.ribbonThickness ?? 0.001;
  const ribbonWidth: Measure = params.ribbonWidth ?? 0.008;
  const kg: number | undefined = params.kg ?? (Object.keys(params).length === 0 ? 0.061 : undefined);
  const w = (density: number) => (kg === undefined ? { type: "density" as const, kgPerM3: density } : { type: "allocated" as const, density });

  const frog: Measure = AutoMovieArchetypeMeasure.difference(length, hair);
  const axis: Measure = AutoMovieArchetypeMeasure.difference(head, radius);

  const uses: Record<string, IAutoMoviePartUse> = {
    stick: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...WOOD,
        shape: {
          type: "strut",
          from: { part: null, offset: { x: 0, y: axis, z: 0 } },
          to: { part: null, offset: { x: length, y: axis, z: 0 } },
          wall: { from: { outer: radius, inner: 0 }, to: { outer: radius, inner: 0 } },
        },
        weight: w(750),
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    frog: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...EBONY, shape: { type: "box", width: frogWidth, height: head, depth: frogDepth }, weight: w(1200) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    head: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...WOOD, shape: { type: "box", width: tipWidth, height: head, depth: tipWidth }, weight: w(750) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    ribbon: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...FABRIC, shape: { type: "box", width: hair, height: ribbonThickness, depth: ribbonWidth }, weight: w(935) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
  };

  const gripSite: Site = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.sum([frog, AutoMovieArchetypeMeasure.product([0.5, grip])]), axis, 0], [0, 1, 0], [1, 0, 0]),
    length: grip,
    radius,
    material: "wood",
  });
  const hairFrog: Site = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([frog, 0, 0], [0, -1, 0], [1, 0, 0]),
    material: "fabric",
    holds: { turnY: { type: "open" } },
  });
  const hairTip: Site = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([length, 0, 0], [0, -1, 0], [1, 0, 0]),
    material: "fabric",
    holds: { turnY: { type: "open" } },
  });

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
    "piece:stick": AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
    "piece:frog": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.difference(frog, AutoMovieArchetypeMeasure.product([0.5, frogWidth])), AutoMovieArchetypeMeasure.product([0.5, head]), 0], [0, 0, 0, 1]), "support"),
    "piece:head": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([0.5, tipWidth])), AutoMovieArchetypeMeasure.product([0.5, head]), 0], [0, 0, 0, 1]), "support"),
    "piece:ribbon": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.sum([frog, AutoMovieArchetypeMeasure.product([0.5, hair])]), AutoMovieArchetypeMeasure.product([0.5, ribbonThickness]), 0], [0, 0, 0, 1]), "support"),
    grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
    hairFrog: AutoMovieArchetypeLocalFrame.port(hairFrog.frame, "support"),
    hairTip: AutoMovieArchetypeLocalFrame.port(hairTip.frame, "support"),
  };
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, { grip: gripSite, hairFrog, hairTip }));
  const joins: Record<string, IAutoMoviePartFixed> = {
    stick: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:stick"), AutoMovieArchetypePart.ref("stick", "origin")),
    frog: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:frog"), AutoMovieArchetypePart.ref("frog", "origin")),
    head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:head"), AutoMovieArchetypePart.ref("head", "origin")),
    ribbon: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:ribbon"), AutoMovieArchetypePart.ref("ribbon", "origin")),
  };
  const hasGive = params.give !== undefined;
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      hairFrog: AutoMovieArchetypePart.ref("body", "hairFrog"),
      hairTip: AutoMovieArchetypePart.ref("body", "hairTip"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      hairFrog: AutoMovieArchetypePart.ref("body", "hairFrog"),
      hairTip: AutoMovieArchetypePart.ref("body", "hairTip"),
    },
    ...(hasGive
      ? {
          controls: { stickSag: { channel: "stickSag" } },
          bends: [
            {
              form: "free" as const,
              part: "stick",
              bend: {
                id: "stickSagBend",
                length,
                about: { x: 0, y: 0, z: 1 },
                sag: params.give!,
                longest: AutoMovieArchetypeMeasure.product([0.125, length]),
                halvings: 3,
                held: "first" as const,
                form: [
                  { at: 0, bend: 0 },
                  { at: 0.5, bend: 1 },
                  { at: 1, bend: 0 },
                ],
                by: { coordinate: { of: "stickSag" }, full: params.give! },
              },
            },
          ],
          rig: {
            channels: [{ id: "stickSag", unit: "m" as const, range: { least: 0, most: params.give! }, rest: 0 }],
          },
        }
      : {}),
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
