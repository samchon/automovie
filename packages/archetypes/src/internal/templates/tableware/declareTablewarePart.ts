import { TABLEWARE_FORMS } from "./TABLEWARE_FORMS";
import { TABLEWARE_MODELS } from "./TABLEWARE_MODELS";
import { TABLEWARE_REFERENCE } from "./TABLEWARE_REFERENCE";
import { TABLEWARE_UNITS } from "./TABLEWARE_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeCase } from "../../../primitives/shapes/AutoMovieArchetypeCase";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTableware } from "../../../templates/props/household/AutoMovieArchetypeTableware";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Site = AutoMovieArchetypeContact.Site;

const SHARES = { foot: 0.6, footInset: 0.3, held: 0.2 } as const;

/** A flat piece with its foot on the origin, its floor and wall preserving the authored outline. */
export function declareTablewarePart(
  params: AutoMovieArchetypeTableware.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeTableware.MODELS = TABLEWARE_MODELS;
  const reference: typeof AutoMovieArchetypeTableware.REFERENCE = TABLEWARE_REFERENCE;
  const units: typeof AutoMovieArchetypeTableware.UNITS = TABLEWARE_UNITS;
  const kind: AutoMovieArchetypeTableware.Kind = params.kind ?? "plate";
  const form: AutoMovieArchetypeTableware.IForm = TABLEWARE_FORMS[kind];
  const selected: string | undefined = kind === "saucer"
    ? undefined
    : params.model ?? (kind === "plate" ? "dinnerPlate" : "serving27");
  const rows = kind === "saucer"
    ? {}
    : (models[kind] as Readonly<Record<string, AutoMovieArchetypeTableware.Figures>> | undefined) ?? {};
  const figures: AutoMovieArchetypeTableware.Figures = kind === "saucer"
    ? reference[kind]
    : { ...reference[kind], ...(selected === undefined ? {} : rows[selected]) };
  const same: boolean = [
    params.matter,
    params.foot,
    params.footLength,
    params.footWidth,
    ...Object.keys(figures)
      .filter((key) => key !== "mass")
      .map((key) => (params as Readonly<Record<string, unknown>>)[key]),
  ].every((value) => value === undefined);
  const kg: AutoMovieArchetypeTableware.PartMeasure | undefined =
    params.kg ?? (same ? figures.mass : undefined);
  const material: AutoMovieArchetypeMatter.Kind =
    params.matter ?? (form.material as AutoMovieArchetypeMatter.Kind);
  const weighed = AutoMovieArchetypeMatter.weighed(material);
  const matter = {
    ...weighed,
    color: params.color ?? form.color,
    ...(kg === undefined ? {} : { weight: { type: "allocated" as const } }),
  };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const basePort: IAutoMoviePartPort = { frame: identity, accepts: "both" };
  let body: IAutoMoviePartLeaf;
  let sites: Record<string, Site>;
  if (form.outline === "rectangular") {
    const length: M = params.length ?? figures.length!;
    const width: M = params.width ?? figures.width!;
    const height: M = params.height ?? figures.height!;
    const thickness: M = params.thickness ?? figures.thickness!;
    const corner: M = params.corner ?? figures.corner ?? 0.02;
    const inset: M = AutoMovieArchetypeMeasure.product([SHARES.footInset, width]);
    const footLength: M = params.footLength ?? AutoMovieArchetypeMeasure.difference(length, inset);
    const footWidth: M = params.footWidth ?? AutoMovieArchetypeMeasure.difference(width, inset);
    const halfHeight: M = AutoMovieArchetypeMeasure.product([0.5, height]);
    const meanLength: M = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([footLength, length])]);
    const meanWidth: M = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([footWidth, width])]);
    const shell = AutoMovieArchetypeCase.flared({
      matter,
      stations: [
        { y: 0, width: footLength, depth: footWidth, cut: corner },
        { y: halfHeight, width: meanLength, depth: meanWidth, cut: corner },
        { y: height, width: length, depth: width, cut: corner },
      ],
      wall: thickness,
      by: "bottom",
      ...(params.drawing === undefined ? {} : { drawing: params.drawing }),
    });
    const reach: M = AutoMovieArchetypeMeasure.product([0.5, length]);
    const rim: M = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, thickness]));
    const edge = (side: 1 | -1): Site => AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.difference(reach, AutoMovieArchetypeMeasure.product([0.5, thickness]))]), rim, 0],
        [{ axis: "y", degrees: side === 1 ? -90 : 90 }],
      ),
      length: AutoMovieArchetypeMeasure.product([SHARES.held, reach]),
      radius: AutoMovieArchetypeMeasure.product([0.5, thickness]),
    });
    sites = {
      top: AutoMovieArchetypeContact.top({
        frame: AutoMovieArchetypeLocalFrame.turns([0, thickness, 0], []),
        width: AutoMovieArchetypeMeasure.difference(footLength, AutoMovieArchetypeMeasure.product([2, thickness])),
        depth: AutoMovieArchetypeMeasure.difference(footWidth, AutoMovieArchetypeMeasure.product([2, thickness])),
      }),
      underside: AutoMovieArchetypeContact.rest({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 180 }]),
        width: footLength,
        depth: footWidth,
      }),
      leftEdge: edge(1),
      rightEdge: edge(-1),
    };
    body = AutoMovieArchetypePart.leaf({
      element: shell.element,
      ports: { base: basePort },
      sites,
    });
  } else {
    const diameter: M = params.diameter ?? figures.diameter!;
    const height: M = params.height ?? figures.height!;
    const thickness: M = params.thickness ?? figures.thickness!;
    const footRadius: M = AutoMovieArchetypeMeasure.product([
      0.5,
      params.foot ?? AutoMovieArchetypeMeasure.product([SHARES.foot, diameter]),
    ]);
    const rimRadius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
    const lean: M = AutoMovieArchetypeMeasure.ratio(
      AutoMovieArchetypeMeasure.product([
        AutoMovieArchetypeMeasure.difference(rimRadius, footRadius),
        thickness,
      ]),
      height,
    );
    const wall: M = AutoMovieArchetypeMeasure.greatest([lean, thickness]);
    const floorRadius: M = AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.difference(footRadius, wall),
      lean,
    ]);
    const shape: IAutoMoviePartLeaf["element"]["shape"] = {
      type: "ring",
      profile: [
        { x: 0, y: 0 },
        { x: footRadius, y: 0 },
        { x: rimRadius, y: height },
        { x: AutoMovieArchetypeMeasure.difference(rimRadius, wall), y: height },
        { x: floorRadius, y: thickness },
        { x: 0, y: thickness },
      ],
    };
    const rim: M = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, thickness]));
    const edge = (side: 1 | -1): Site => AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.difference(rimRadius, AutoMovieArchetypeMeasure.product([0.5, thickness]))]), rim, 0],
        [{ axis: "y", degrees: side === 1 ? -90 : 90 }],
      ),
      length: AutoMovieArchetypeMeasure.product([SHARES.held, rimRadius]),
      radius: AutoMovieArchetypeMeasure.product([0.5, thickness]),
    });
    sites = {
      top: AutoMovieArchetypeContact.top({
        frame: AutoMovieArchetypeLocalFrame.turns([0, thickness, 0], []),
        radius: floorRadius,
      }),
      underside: AutoMovieArchetypeContact.rest({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 180 }]),
        radius: footRadius,
      }),
      leftEdge: edge(1),
      rightEdge: edge(-1),
    };
    body = AutoMovieArchetypePart.leaf({
      element: { ...matter, shape },
      ports: { base: basePort },
      sites,
      ...(params.drawing === undefined ? {} : { drawing: params.drawing }),
    });
  }
  const refs = Object.fromEntries(
    Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("body", name)]),
  );
  return {
    ...AutoMovieArchetypePart.assemble({
      base: "body",
      uses: { body: AutoMovieArchetypePart.use(body) },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("body", "base") },
      sites: refs,
      ...(kg === undefined ? {} : { totalKg: kg }),
      draw: {
        family: "tableware",
        units,
        choices: {
          kind: { value: form.name, options: { plate: {}, platter: {}, saucer: {} } },
          ...(kind === "saucer"
            ? {}
            : {
                model: {
                  value: selected,
                  options: Object.fromEntries(Object.keys(rows).map((name) => [name, {}])),
                },
              }),
        },
      },
    }),
    acoustic: form.acoustic,
  };
}
