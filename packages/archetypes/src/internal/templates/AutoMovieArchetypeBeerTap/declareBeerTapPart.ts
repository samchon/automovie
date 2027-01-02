import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeBeerTap } from "../../../templates/architecture/AutoMovieArchetypeBeerTap";
import { BEER_TAP_CONSTANTS } from "./BEER_TAP_CONSTANTS";
const { BEER_TAP_BANDS, BEER_TAP_COLORS, BEER_TAP_REFERENCE, BEER_TAP_UNITS } = BEER_TAP_CONSTANTS;

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const TURNED = AutoMovieArchetypeFinish.turned({
  meridian: [[0.92, 0], [1, 0.06], [1, 0.94], [0.92, 1]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function tubeLeaf(radius: M, length: M, material: string, color: string, share: number, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: length, outer: radius }] }, material, color, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a beer tower on its counter with two faucets toward `+Z`, each with its own lever. */
export function declareBeerTapPart(params: AutoMovieArchetypeBeerTap.IPartParams = {}): IAutoMoviePartAssembly {
  const usePublished = (params.source ?? "published") === "published";
  const b = BEER_TAP_BANDS;
  const r = BEER_TAP_REFERENCE;
  const colors = { ...BEER_TAP_COLORS, ...params.colors };
  const height: M = params.height ?? b.height.value;
  const columnDiameter: M = params.columnDiameter ?? b.columnDiameter.value;
  const baseDiameter: M = params.baseDiameter ?? b.baseDiameter.value;
  const headDiameter: M = params.headDiameter ?? b.headDiameter.value;
  const spacing: M = params.spacing ?? b.spacing.value;
  const faucetLength: M = params.faucetLength ?? b.faucetLength.value;
  const faucetOut: M = params.faucetOut ?? b.faucetOut.value;
  const faucetDrop: M = params.faucetDrop ?? b.faucetDrop.value;
  const studRise: M = params.studRise ?? b.studRise.value;
  const plate: M = params.plate ?? r.plate;
  const bodyWidth: M = params.bodyWidth ?? r.bodyWidth;
  const studWidth: M = params.studWidth ?? r.studWidth;
  const headWidth: M = params.headWidth ?? r.headWidth;
  const pull: M = params.pull ?? r.pull;
  const mass: M = params.mass ?? r.mass;

  const bar: M = mul([0.5, bodyWidth]);
  const headR: M = mul([0.5, headDiameter]);
  const middle: M = diff(height, headR);
  const out: M = sum([headR, faucetOut]);
  const mouth: M = diff(middle, faucetDrop);

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    basePlate: { frame: place([0, 0, 0]), accepts: "support" },
    column: { frame: place([0, plate, 0]), accepts: "support" },
    head: { frame: place([mul([-0.5, headWidth]), middle, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
  };
  const bodySites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {};
  const uses: Record<string, IAutoMoviePartUse> = {
    basePlate: AutoMovieArchetypePart.use(tubeLeaf(mul([0.5, baseDiameter]), plate, "stainlessSteel", colors.tower, 0.8, params.drawings?.["body-base"] ?? TURNED)),
    column: AutoMovieArchetypePart.use(tubeLeaf(mul([0.5, columnDiameter]), diff(height, sum([headDiameter, plate])), "stainlessSteel", colors.tower, 1, params.drawings?.["body-column"] ?? TURNED)),
    head: AutoMovieArchetypePart.use(tubeLeaf(headR, headWidth, "stainlessSteel", colors.tower, 1.6, params.drawings?.["body-head"] ?? TURNED)),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    basePlate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "basePlate"), AutoMovieArchetypePart.ref("basePlate", "origin")),
    column: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "column"), AutoMovieArchetypePart.ref("column", "origin")),
    head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "head"), AutoMovieArchetypePart.ref("head", "origin")),
  };
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("frame", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, { readonly joint: string }> = {};

  for (const [side, share] of [["left", 0.5], ["right", -0.5]] as const) {
    const x: M = mul([share, spacing]);
    const mouthSite = AutoMovieArchetypeContact.point({ frame: place([x, mouth, out], [0, -1, 0], [1, 0, 0]) });
    bodySites[`${side}Mouth`] = mouthSite;
    framePorts[`${side}Faucet`] = { frame: place([x, middle, headR], [0, 0, 1], [1, 0, 0]), accepts: "support" };
    framePorts[`${side}Spout`] = { frame: place([x, mouth, out]), accepts: "support" };
    framePorts[`${side}Mouth`] = { frame: mouthSite.frame, accepts: "support" };
    framePorts[`${side}Pull`] = { frame: place([x, middle, out], [1, 0, 0], [0, 1, 0]), accepts: "support" };
    uses[`${side}Faucet`] = AutoMovieArchetypePart.use(tubeLeaf(bar, faucetLength, "brass", colors.faucets, 0.5));
    uses[`${side}Spout`] = AutoMovieArchetypePart.use(tubeLeaf(bar, diff(faucetDrop, bar), "brass", colors.faucets, 0.2));
    const tapSite = AutoMovieArchetypeContact.point({ frame: place([0, diff(studRise, faucetDrop), 0], [0, 0, 1], [0, 1, 0]) });
    uses[`${side}Pull`] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "tube", stations: [{ y: 0, outer: mul([0.5, studWidth]) }, { y: diff(studRise, sum([faucetDrop, bar])), outer: mul([0.5, studWidth]) }] },
          material: "brass",
          color: colors.faucets,
          weight: { type: "allocated", share: 0.05 },
        },
        ports: { hinge: { frame: place([0, mul([-1, bar]), 0], [1, 0, 0], [0, 1, 0]), accepts: "base" }, [`${side}Tap`]: { frame: tapSite.frame, accepts: "support" } },
        sites: { [`${side}Tap`]: tapSite },
      }),
    );
    joins[`${side}Faucet`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${side}Faucet`), AutoMovieArchetypePart.ref(`${side}Faucet`, "origin"));
    joins[`${side}Spout`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${side}Spout`), AutoMovieArchetypePart.ref(`${side}Spout`, "origin"));
    joins[`${side}Pull`] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", `${side}Pull`), AutoMovieArchetypePart.ref(`${side}Pull`, "hinge"), [0, pull]);
    controls[`${side}Pull`] = { joint: `${side}Pull` };
    ports[`${side}Mouth`] = AutoMovieArchetypePart.ref("frame", `${side}Mouth`);
    ports[`${side}Tap`] = AutoMovieArchetypePart.ref(`${side}Pull`, `${side}Tap`);
    sites[`${side}Mouth`] = AutoMovieArchetypePart.ref("frame", `${side}Mouth`);
    sites[`${side}Tap`] = AutoMovieArchetypePart.ref(`${side}Pull`, `${side}Tap`);
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, bodySites));

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({
    height: usePublished || params.height !== undefined ? height : undefined,
    columnDiameter: usePublished || params.columnDiameter !== undefined ? columnDiameter : undefined,
    baseDiameter: usePublished || params.baseDiameter !== undefined ? baseDiameter : undefined,
    headDiameter: usePublished || params.headDiameter !== undefined ? headDiameter : undefined,
    spacing: usePublished || params.spacing !== undefined ? spacing : undefined,
    faucetLength: usePublished || params.faucetLength !== undefined ? faucetLength : undefined,
    faucetOut: usePublished || params.faucetOut !== undefined ? faucetOut : undefined,
    faucetDrop: usePublished || params.faucetDrop !== undefined ? faucetDrop : undefined,
    studRise: usePublished || params.studRise !== undefined ? studRise : undefined,
    plate, bodyWidth, studWidth, headWidth, pull, mass,
  })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const reqTap = (key: string) =>
    AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeBeerTap.Dimension>("m", 0, null, `The specimen has a ${key}.`, { open: "minimum", required: true as const });

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<AutoMovieArchetypeBeerTap.Dimension>({
      family: "beerTap",
      units: BEER_TAP_UNITS,
      bands: usePublished ? BEER_TAP_BANDS : undefined,
      fixed: numeric,
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {},
            specimen: {
              limits: {
                height: reqTap("height"),
                columnDiameter: reqTap("columnDiameter"),
                baseDiameter: reqTap("baseDiameter"),
                headDiameter: reqTap("headDiameter"),
                spacing: reqTap("spacing"),
                faucetLength: reqTap("faucetLength"),
                faucetOut: reqTap("faucetOut"),
                faucetDrop: reqTap("faucetDrop"),
                studRise: reqTap("studRise"),
              },
            },
          },
        },
      },
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive("m", "Tower height."),
        columnDiameter: AutoMovieArchetypeDraw.limitPositive("m", "Column diameter."),
        baseDiameter: AutoMovieArchetypeDraw.limitPositive("m", "Base diameter."),
        headDiameter: AutoMovieArchetypeDraw.limitPositive("m", "Head diameter."),
        spacing: AutoMovieArchetypeDraw.limitPositive("m", "Faucet spacing."),
        faucetLength: AutoMovieArchetypeDraw.limitPositive("m", "Faucet length."),
        faucetOut: AutoMovieArchetypeDraw.limitPositive("m", "Faucet spout reach."),
        faucetDrop: AutoMovieArchetypeDraw.limitPositive("m", "Faucet spout drop."),
        studRise: AutoMovieArchetypeDraw.limitPositive("m", "Lever stud rise."),
        plate: AutoMovieArchetypeDraw.limitPositive("m", "Base plate thickness."),
        bodyWidth: AutoMovieArchetypeDraw.limitPositive("m", "Faucet body width."),
        studWidth: AutoMovieArchetypeDraw.limitPositive("m", "Lever stud width."),
        headWidth: AutoMovieArchetypeDraw.limitPositive("m", "Head width."),
        pull: AutoMovieArchetypeDraw.limitAngle(0, 90, "Lever pull angle."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Beer tower mass."),
      },
    }),
    uses,
    joins,
    controls,
    ports,
    sites,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [["leftPull", "rightPull"], ["leftMouth", "rightMouth"], ["leftTap", "rightTap"]],
        }),
      ],
    },
    totalKg: mass,
  });
}
