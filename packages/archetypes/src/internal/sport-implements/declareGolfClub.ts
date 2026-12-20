import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";

/** A head resting on its sole with the shaft and grip rising from its heel. */
export function declareGolfClub(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeGolfClub.Dimension>,
  params: AutoMovieArchetypeGolfClub.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGolfClub.Affordance,
  AutoMovieArchetypeGolfClub.Dimension
> {
  const length = { dimension: "length" } as const;
  const headWidth = { dimension: "headWidth" } as const;
  const headDepth = { dimension: "headDepth" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const { kind } = params;
  const hands = [
    { name: "primaryGrip", share: 1 / 4 },
    { name: "supportGrip", share: 3 / 4 },
  ] as const;
  const neck = ({ operator: "+", left: length, right: -params.gripLength } as const);
  const wrapped = ({ operator: "*", left: gripDiameter, right: 1 / 2 } as const);
  const held = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "golfClub",
    name: kind,
    draw,
    parts: [
      {
        id: "head",
        color: kind === "driver" ? "#2c2f33" : "#b8bcc2",
        density: params.headDensity,
        shape: {
          type: "box",
          width: headWidth,
          height: params.headHeight,
          depth: headDepth,
        },
      },
      {
        id: "shaft",
        color: "#8a8d91",
        shape: {
          type: "strut",
          radius: params.shaftDiameter / 2,
          from: { part: "head", align: { x: "min", y: "max" } },
          to: { part: null, offset: { y: neck } },
        },
      },
      {
        id: "grip",
        color: "#1d1f22",
        shape: {
          type: "strut",
          radius: wrapped,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "head", align: { x: "min", y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "grip", axes: "model", facing: held },
        grip: "two-hand",
        aperture: gripDiameter,
        length: params.gripLength,
      },
      ...hands.map(
        ({
          name,
          share,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeGolfClub.Affordance>, AutoMovieArchetypeGolfClub.Dimension> => ({
          id: name,
          kind: "handle",
          symmetry: "round",
          at: {
            part: "grip",
            axes: "model",
            align: { y: { share } },
            facing: held,
          },
          grip: "power",
          aperture: gripDiameter,
          length: params.gripLength / 2,
        }),
      ),
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: headWidth,
      },
      {
        id: "head",
        kind: "surface",
        direction: "along",
        at: { part: "head", facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
