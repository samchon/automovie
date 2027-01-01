import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a snowboard with a lofted waisted deck, bindings, highbacks and hinged straps. */
export function declareSnowboardPart(input: {
  readonly length?: M;
  readonly waist?: M;
  readonly stance?: M;
  readonly endLength?: M;
  readonly padHeight?: M;
  readonly padDepth?: M;
  readonly instep?: M;
  readonly strapWidth?: M;
  readonly strapThickness?: M;
  readonly backHeight?: M;
  readonly backThickness?: M;
  readonly opening?: M;
  readonly hip?: M;
  readonly tip?: M;
  readonly thickness?: M;
  readonly rise?: M;
  readonly massKg?: M;
  readonly goofy?: boolean;
  readonly colors?: Readonly<Partial<Record<"deck" | "pads" | "straps", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.54;
  const waist = input.waist ?? 0.25;
  const stance = input.stance ?? 0.53;
  const endLength = input.endLength ?? 0.2;
  const padHeight = input.padHeight ?? 0.015;
  const padDepth = input.padDepth ?? 0.13;
  const instep = input.instep ?? 0.13;
  const strapWidth = input.strapWidth ?? 0.05;
  const strapThickness = input.strapThickness ?? 0.006;
  const backHeight = input.backHeight ?? 0.24;
  const backThickness = input.backThickness ?? 0.01;
  const opening = input.opening ?? 120;
  const hip = input.hip ?? 0.29;
  const tip = input.tip ?? 0.17;
  const thickness = input.thickness ?? 0.012;
  const rise = input.rise ?? 0.046;
  const massKg = input.massKg ?? 3;
  const goofy = input.goofy === true;
  const colors = { deck: "#35999e", pads: "#25384a", straps: "#1c2a37", ...input.colors };
  const half = AutoMovieArchetypeMeasure.product([0.5, length]);
  const run = AutoMovieArchetypeMeasure.difference(half, endLength);
  const halfwayW = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.75, waist]), AutoMovieArchetypeMeasure.product([0.25, hip])]);
  const section = (z: M, w: M, y: M) => {
    const l = AutoMovieArchetypeMeasure.product([-0.5, w]);
    const r = AutoMovieArchetypeMeasure.product([0.5, w]);
    const top = AutoMovieArchetypeMeasure.sum([y, thickness]);
    return [{ x: l, y, z }, { x: r, y, z }, { x: r, y: top, z }, { x: l, y: top, z }];
  };
  const deckSections = [
    section(AutoMovieArchetypeMeasure.product([-1, half]), tip, rise),
    section(AutoMovieArchetypeMeasure.product([-1, run]), hip, 0),
    section(AutoMovieArchetypeMeasure.product([-0.5, run]), halfwayW, 0),
    section(0, waist, 0),
    section(AutoMovieArchetypeMeasure.product([0.5, run]), halfwayW, 0),
    section(run, hip, 0),
    section(half, tip, rise),
  ];
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const padTop = AutoMovieArchetypeMeasure.sum([thickness, padHeight]);
  const heelSign: 1 | -1 = goofy ? 1 : -1;
  const halfBack = AutoMovieArchetypeMeasure.product([0.5, backThickness]);
  const heelX = AutoMovieArchetypeMeasure.product([heelSign, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, waist]), halfBack)]);
  const frontZ = AutoMovieArchetypeMeasure.product([-0.5, stance]);
  const rearZ = AutoMovieArchetypeMeasure.product([0.5, stance]);
  const heelQuat: readonly [number, number, number, number] = [-0.5, -0.5, -0.5, 0.5];
  const topSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns([0, thickness, 0], []),
    shape: { type: "pad", width: waist, depth: AutoMovieArchetypeMeasure.product([2, run]) },
  });
  const leftEdge = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-0.5, waist]), 0, 0], []) });
  const rightEdge = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([0.5, waist]), 0, 0], []) });
  const bindingSite = (z: M) => AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns([0, padTop, z], []),
    shape: { type: "pad", width: waist, depth: padDepth },
  });
  const frontBinding = bindingSite(frontZ);
  const rearBinding = bindingSite(rearZ);
  const sites = {
    top: topSite,
    leftEdge,
    rightEdge,
    frontBinding,
    rearBinding,
  };
  const deckPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  for (const [name, site] of Object.entries(sites)) deckPorts[name] = { frame: site.frame, accepts: "support" };
  const deck = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "loft", outer: deckSections },
      material: "composite",
      color: colors.deck,
      weight: { type: "allocated" },
    },
    ports: deckPorts,
    sites,
  });
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    mount: { frame: identity, accepts: "support" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    deck: AutoMovieArchetypePart.use(deck),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed> | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {};
  const exportedSites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  for (const name of Object.keys(sites)) {
    exportedSites[name] = AutoMovieArchetypePart.ref("deck", name);
  }
  for (const { side, z } of [
    { side: "front", z: frontZ },
    { side: "rear", z: rearZ },
  ] as const) {
    const pad = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: waist, height: padHeight, depth: padDepth },
        material: "plastic",
        color: colors.pads,
        weight: { type: "allocated" },
      },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    framePorts[`${side}PadAt`] = {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([thickness, AutoMovieArchetypeMeasure.product([0.5, padHeight])]), z], []),
      accepts: "support",
    };
    uses[`${side}Pad`] = AutoMovieArchetypePart.use(pad);
    joins[`${side}Pad`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${side}PadAt`), AutoMovieArchetypePart.ref(`${side}Pad`, "base"));
    const back = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: backThickness, height: backHeight, depth: padDepth },
        material: "plastic",
        color: colors.straps,
        weight: { type: "allocated" },
      },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    framePorts[`${side}BackAt`] = {
      frame: AutoMovieArchetypeLocalFrame.turns([heelX, AutoMovieArchetypeMeasure.sum([padTop, AutoMovieArchetypeMeasure.product([0.5, backHeight])]), z], []),
      accepts: "support",
    };
    uses[`${side}Back`] = AutoMovieArchetypePart.use(back);
    joins[`${side}Back`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${side}BackAt`), AutoMovieArchetypePart.ref(`${side}Back`, "base"));
    const hingeY = padTop;
    const hingeZ = AutoMovieArchetypeMeasure.sum([z, AutoMovieArchetypeMeasure.product([0.5, padDepth])]);
    const strapCenterY = AutoMovieArchetypeMeasure.sum([paddingTop(padTop), AutoMovieArchetypeMeasure.product([0.5, strapThickness])]);
    const strapCenterZ = z;
    const localY = AutoMovieArchetypeMeasure.difference(hingeY, strapCenterY);
    const localZ = AutoMovieArchetypeMeasure.difference(hingeZ, strapCenterZ);
    const strap = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: waist, height: strapThickness, depth: strapWidth },
        material: "plastic",
        color: colors.straps,
        weight: { type: "allocated" },
      },
      ports: {
        base: {
          frame: AutoMovieArchetypeLocalFrame.quaternion([0, localY, localZ], heelQuat),
          accepts: "both",
        },
      },
    });
    framePorts[`${side}StrapPivot`] = {
      frame: AutoMovieArchetypeLocalFrame.quaternion([0, hingeY, hingeZ], heelQuat),
      accepts: "both",
    };
    uses[`${side}StrapBody`] = AutoMovieArchetypePart.use(strap);
    joins[`${side}Strap`] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("frame", `${side}StrapPivot`),
      AutoMovieArchetypePart.ref(`${side}StrapBody`, "base"),
      [0, opening],
    );
  }
  function paddingTop(value: M): M {
    return AutoMovieArchetypeMeasure.sum([value, instep]);
  }
  const frame = AutoMovieArchetypePart.frame(framePorts);
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), ...uses },
    joins: {
      ...joins,
      deck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("deck", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...exportedSites },
    sites: exportedSites,
    controls: {
      frontStrap: { joint: "frontStrap" },
      rearStrap: { joint: "rearStrap" },
      frontBuckle: { channel: "frontBuckle" },
      rearBuckle: { channel: "rearBuckle" },
    },
    rig: {
      channels: [
        AutoMovieArchetypeCoupling.release("frontBuckle"),
        AutoMovieArchetypeCoupling.release("rearBuckle"),
      ],
      couplings: [
        AutoMovieArchetypeCoupling.hold({
          id: "frontBuckleCatch",
          held: "frontStrap",
          while: [
            { by: "frontStrap", from: 0, to: 0 },
            { by: "frontBuckle", from: 0, to: 0 },
          ],
        }),
        AutoMovieArchetypeCoupling.hold({
          id: "rearBuckleCatch",
          held: "rearStrap",
          while: [
            { by: "rearStrap", from: 0, to: 0 },
            { by: "rearBuckle", from: 0, to: 0 },
          ],
        }),
      ],
    },
    totalKg: massKg,
  });
}
