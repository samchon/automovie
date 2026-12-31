import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare an alpine ski with cambered loft, toe binding and hinged releasable heel piece. */
export function declareSkiPart(input: {
  readonly size?: "163cm" | "169cm" | "175cm" | "180cm";
  readonly length?: M;
  readonly thickness?: M;
  readonly tip?: M;
  readonly waist?: M;
  readonly tail?: M;
  readonly stance?: M;
  readonly tipLength?: M;
  readonly tipRise?: M;
  readonly tailLength?: M;
  readonly tailRise?: M;
  readonly endWidth?: M;
  readonly endThickness?: M;
  readonly camber?: M;
  readonly contact?: M;
  readonly soleLength?: M;
  readonly bindingLength?: M;
  readonly bindingWidth?: M;
  readonly bindingHeight?: M;
  readonly heelLift?: M;
  readonly linearMass?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"ski" | "binding", string>>>;
} = {}): IAutoMoviePartAssembly {
  const sizes = { "163cm": 1.63, "169cm": 1.69, "175cm": 1.75, "180cm": 1.8 } as const;
  const length = input.length ?? sizes[input.size ?? "175cm"];
  const thickness = input.thickness ?? 0.0225;
  const tip = input.tip ?? 0.129;
  const waist = input.waist ?? 0.098;
  const tail = input.tail ?? 0.12;
  const stance = input.stance ?? 0.02;
  const tipLength = input.tipLength ?? 0.2;
  const tipRise = input.tipRise ?? 0.06;
  const tailLength = input.tailLength ?? 0.12;
  const tailRise = input.tailRise ?? 0.03;
  const endWidth = input.endWidth ?? 0.05;
  const endThickness = input.endThickness ?? 0.008;
  const camber = input.camber ?? 0.005;
  const contact = input.contact ?? 0.04;
  const soleLength = input.soleLength ?? 0.305;
  const bindingLength = input.bindingLength ?? 0.09;
  const bindingWidth = input.bindingWidth ?? 0.07;
  const bindingHeight = input.bindingHeight ?? 0.045;
  const heelLift = input.heelLift ?? 50;
  const linearMass = input.linearMass ?? 1.84 / 1.75;
  const massKg = input.massKg ?? AutoMovieArchetypeMeasure.product([length, linearMass]);
  const colors = { ski: "#d6202b", binding: "#25282d", ...input.colors };
  const half = AutoMovieArchetypeMeasure.product([0.5, length]);
  const front = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-1, half]), tipLength]);
  const rear = AutoMovieArchetypeMeasure.difference(half, tailLength);
  const section = (z: M, w: M, y: M, deep: M): { readonly x: M; readonly y: M; readonly z: M }[] => {
    const l = AutoMovieArchetypeMeasure.product([-0.5, w]);
    const r = AutoMovieArchetypeMeasure.product([0.5, w]);
    const top = AutoMovieArchetypeMeasure.sum([y, deep]);
    return [
      { x: l, y, z }, { x: r, y, z }, { x: r, y: top, z }, { x: l, y: top, z },
    ];
  };
  const halfway = (end: M, w: M) => section(
    AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([end, stance])]),
    AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.75, waist]), AutoMovieArchetypeMeasure.product([0.25, w])]),
    AutoMovieArchetypeMeasure.product([0.75, camber]),
    AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([thickness, endThickness])]),
  );
  const sections = [
    section(AutoMovieArchetypeMeasure.product([-1, half]), endWidth, tipRise, endThickness),
    section(front, tip, 0, endThickness),
    halfway(front, tip),
    section(stance, waist, camber, thickness),
    halfway(rear, tail),
    section(rear, tail, 0, endThickness),
    section(half, endWidth, tailRise, endThickness),
  ];
  const deckTop = AutoMovieArchetypeMeasure.sum([camber, thickness]);
  const halfBindSpan = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([soleLength, bindingLength])]);
  const toeZ = AutoMovieArchetypeMeasure.difference(stance, halfBindSpan);
  const heelZ = AutoMovieArchetypeMeasure.sum([stance, halfBindSpan]);
  const halfBindH = AutoMovieArchetypeMeasure.product([0.5, bindingHeight]);
  const halfThick = AutoMovieArchetypeMeasure.product([0.5, endThickness]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const stanceSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns([0, deckTop, stance], []),
    shape: { type: "pad", width: waist, depth: soleLength },
  });
  const restSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns([0, camber, stance], []),
    shape: { type: "pad", width: waist, depth: contact },
  });
  const leftEdge = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([-0.5, waist]), camber, stance], [0, -Math.SQRT1_2, 0, Math.SQRT1_2]),
    shape: { type: "handle", length: contact, radius: halfThick },
  });
  const rightEdge = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([0.5, waist]), camber, stance], [0, Math.SQRT1_2, 0, Math.SQRT1_2]),
    shape: { type: "handle", length: contact, radius: halfThick },
  });
  const sites = { stance: stanceSite, rest: restSite, leftEdge, rightEdge };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const ski = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "loft", outer: sections },
      material: "composite",
      color: colors.ski,
      weight: { type: "allocated" },
    },
    ports,
    sites,
  });
  const binding = () => AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: bindingWidth, height: bindingHeight, depth: bindingLength },
      material: "plastic",
      color: colors.binding,
      weight: { type: "allocated" },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const heelQuat: readonly [number, number, number, number] = [-0.5, -0.5, -0.5, 0.5];
  const heelLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: bindingWidth, height: bindingHeight, depth: bindingLength },
      material: "plastic",
      color: colors.binding,
      weight: { type: "allocated" },
    },
    ports: {
      base: {
        frame: AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.difference(0, halfBindH), halfBindSpan], heelQuat),
        accepts: "both",
      },
    },
  });
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    mount: { frame: identity, accepts: "base" },
    toeMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([deckTop, halfBindH]), toeZ], []), accepts: "base" },
    heelPivot: { frame: AutoMovieArchetypeLocalFrame.quaternion([0, deckTop, AutoMovieArchetypeMeasure.sum([heelZ, halfBindSpan])], heelQuat), accepts: "both" },
  };
  const frame = AutoMovieArchetypePart.frame(framePorts);
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      ski: AutoMovieArchetypePart.use(ski),
      toePiece: AutoMovieArchetypePart.use(binding()),
      heelPiece: AutoMovieArchetypePart.use(heelLeaf),
    },
    joins: {
      ski: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("ski", "base")),
      toePiece: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "toeMount"), AutoMovieArchetypePart.ref("toePiece", "base")),
      heelLift: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "heelPivot"), AutoMovieArchetypePart.ref("heelPiece", "base"), [0, heelLift]),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      stance: AutoMovieArchetypePart.ref("ski", "stance"),
      rest: AutoMovieArchetypePart.ref("ski", "rest"),
      leftEdge: AutoMovieArchetypePart.ref("ski", "leftEdge"),
      rightEdge: AutoMovieArchetypePart.ref("ski", "rightEdge"),
    },
    sites: {
      stance: AutoMovieArchetypePart.ref("ski", "stance"),
      rest: AutoMovieArchetypePart.ref("ski", "rest"),
      leftEdge: AutoMovieArchetypePart.ref("ski", "leftEdge"),
      rightEdge: AutoMovieArchetypePart.ref("ski", "rightEdge"),
    },
    controls: {
      heelLift: { joint: "heelLift" },
      bindingRelease: { channel: "bindingRelease" },
    },
    rig: {
      channels: [AutoMovieArchetypeCoupling.release("bindingRelease")],
      couplings: [
        AutoMovieArchetypeCoupling.hold({
          id: "bindingReleaseCatch",
          held: "heelLift",
          while: [
            { by: "heelLift", from: 0, to: 0 },
            { by: "bindingRelease", from: 0, to: 0 },
          ],
        }),
      ],
    },
    totalKg: massKg,
  });
}

