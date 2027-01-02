import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeKeyField } from "../../../../templates/mechanisms/AutoMovieArchetypeKeyField";
import { AutoMovieArchetypeMatter } from "../../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

type Field = IObjectPart.IPlaced & { readonly width: Measure; readonly depth: Measure };
type Cap = { readonly height: Measure; readonly stroke: Measure; readonly edge?: Measure };
type Shape =
  | {
      readonly width: Measure;
      readonly depth: Measure;
      readonly face?: { readonly width: Measure; readonly depth: Measure };
    }
  | { readonly diameter: Measure };
interface IPlace {
  readonly name: string;
  readonly control: string;
  readonly site: string;
  readonly x: Measure;
  readonly z: Measure;
}

const UP = [0, 0, 0, 1] as const;
const DOWN = [1, 0, 0, 0] as const;

function port(
  xyz: readonly [Measure, Measure, Measure],
  accepts: IAutoMoviePartPort["accepts"] = "both",
  xyzw: readonly [number, number, number, number] = UP,
): IAutoMoviePartPort {
  return { frame: { xyz, xyzw }, accepts };
}

/** A single cap design repeated at named places on the field. */
export function pressedKeyBank(
  field: Field,
  cap: Cap,
  shape: Shape,
  places: readonly IPlace[],
): IObjectPart.IComponent {
  const { width: _width, depth: _depth, ...placed } = field;
  const ports: Record<string, IAutoMoviePartPort> = { base: port([0, 0, 0]) };
  for (const { name, x, z } of places)
    ports[`slot:${name}`] = port([x, 0, z], "support");
  const copies = places.map(({ name, x: _x, z: _z, control: _control, site }) => ({
    key: name,
    site,
    at: AutoMovieArchetypePart.ref("bed", `slot:${name}`),
  }));
  return {
    ...placed,
    part: AutoMovieArchetypeKeyField.part({
      base: "bed",
      body: AutoMovieArchetypePart.frame(
        ports,
        {
          keybed: {
            frame: { xyz: [0, 0, 0], xyzw: UP },
            surface: { type: "rectangle", width: _width, depth: _depth },
          },
        },
      ),
      keys: {
        keys: { type: "pressed", part: capPart(shape), copies },
      },
      publish: {
        ports: { base: AutoMovieArchetypePart.ref("bed", "base") },
        sites: { keybed: AutoMovieArchetypePart.ref("bed", "keybed") },
      },
    }),
    controls: Object.fromEntries(places.map(({ control, name }) => [control, name])),
    sites: Object.fromEntries(places.map(({ site }) => [site, site])),
  };

  function capPart(key: Shape): IAutoMoviePartAssembly {
    const half = cap.height;
    const slot = AutoMovieArchetypePart.frame({
      base: port([0, 0, 0], "base"),
      track: port([0, 0, 0], "support", DOWN),
    });
    const leaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.weighed("plastic"),
        shape:
          "diameter" in key
            ? { type: "cylinder", radius: scaledHalf(key.diameter), height: cap.height }
            : { type: "box", width: key.width, height: cap.height, depth: key.depth },
      },
      ports: { mount: port([0, AutoMovieArchetypeMeasure.product<string>([-0.5, half]), 0], "base", DOWN) },
      sites: {
        face: {
          frame: { xyz: [0, scaledHalf(half), 0], xyzw: UP },
          ...("diameter" in key
            ? { surface: { type: "round", radius: scaledHalf(key.diameter) } }
            : {
                width: key.face?.width ?? key.width,
                depth: key.face?.depth ?? key.depth,
                surface: {
                  type: "rectangle",
                  width: key.face?.width ?? key.width,
                  depth: key.face?.depth ?? key.depth,
                },
              }),
        },
      },
      ...(!("diameter" in key) && cap.edge !== undefined
        ? {
            drawing: {
              type: "bevel" as const,
              width: key.width,
              height: cap.height,
              depth: key.depth,
              inset: cap.edge,
            },
          }
        : {}),
    });
    return AutoMovieArchetypeKeyField.part({
      base: "slot",
      body: slot,
      keys: {
        cap: {
          part: leaf,
          at: AutoMovieArchetypePart.ref("slot", "track"),
          demand: { mount: "mount", sites: { face: {} } },
          joinName: "press",
          stroke: cap.stroke,
          publish: { sites: { face: "face" } },
        },
      },
      publish: { ports: { base: AutoMovieArchetypePart.ref("slot", "base") } },
    });
  }
}

function scaledHalf(measure: Measure): Measure {
  return AutoMovieArchetypeMeasure.product<string>([0.5, measure]);
}
