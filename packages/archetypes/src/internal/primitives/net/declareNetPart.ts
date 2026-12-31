import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeNet } from "../../../primitives/media/AutoMovieArchetypeNet";
import { AutoMovieArchetypeSheet } from "../../../primitives/media/AutoMovieArchetypeSheet";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { netPinPorts } from "./netPinPorts";

const ORIGIN = { type: "turns", xyz: [0, 0, 0], turns: [] } as const;

function strandPortName(pins: AutoMovieArchetypeNet.Pins): string {
  let name = "strands";
  while (Object.hasOwn(pins, name)) name += "_";
  return name;
}

/** A net of drawn strands and one physical panel, stiff or with a yielding panel. */
export function declareNetPart(input: AutoMovieArchetypeNet.IInput): IAutoMoviePartAssembly {
  const pins = input.pins ?? {};
  const strandPort = strandPortName(pins);
  const strandShape: IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Shape,
    string
  > = {
    type: "pattern",
    rule: {
      type: "strings",
      width: input.twine,
      depth: input.twine,
      panel: { outline: input.outline },
      families: input.families,
      ...(input.weave !== undefined ? { weave: input.weave } : {}),
    },
  };
  const strands: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...input.matter,
      weight: { type: "drawing" },
      shape: strandShape,
    },
    ports: {
      base: { frame: ORIGIN, accepts: "both" },
    },
  });
  const panelMatter = { ...input.matter, opacity: 0 };
  let panel: IAutoMoviePartLeaf;
  if (input.limp === undefined) {
    const stiff = AutoMovieArchetypePlate.part({
      matter: panelMatter,
      outline: input.outline,
      thickness: input.backing,
    });
    panel = AutoMovieArchetypePart.leaf({
      ...stiff,
      ports: {
        ...stiff.ports,
        base: {
          frame: {
            type: "facing",
            xyz: [0, 0, 0],
            out: [0, 0, 1],
            along: [1, 0, 0],
          },
          accepts: "both",
        },
        ...netPinPorts(pins),
        [strandPort]: { frame: ORIGIN, accepts: "support" },
      },
    });
  } else {
    const sheet = AutoMovieArchetypeSheet.part({
      matter: panelMatter,
      outline: input.outline,
      thickness: input.backing,
      fabric: input.limp.fabric,
      along: input.limp.along,
      source: input.limp.source,
      ...(input.limp.open !== undefined ? { open: input.limp.open } : {}),
      pins,
    });
    panel = AutoMovieArchetypePart.leaf({
      ...sheet,
      ports: {
        ...sheet.ports,
        [strandPort]: { frame: ORIGIN, accepts: "support" },
      },
    });
  }
  const pinRefs: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  for (const name of Object.keys(pins)) pinRefs[name] = AutoMovieArchetypePart.ref("panel", name);
  const ports: NonNullable<IAutoMoviePartAssembly["ports"]> =
    input.limp === undefined
      ? { base: AutoMovieArchetypePart.ref("panel", "base"), ...pinRefs }
      : pinRefs;
  return AutoMovieArchetypePart.assemble({
    base: "panel",
    uses: {
      panel: AutoMovieArchetypePart.use(panel),
      strands: AutoMovieArchetypePart.use(strands),
    },
    joins: {
      strands: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("panel", strandPort), AutoMovieArchetypePart.ref("strands", "base")),
    },
    ports,
  });
}
