import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeMixer } from "../../../templates/architecture/AutoMovieArchetypeMixer";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of a deck slab hosting a mixer. */
export function declareMixerDeck(input: AutoMovieArchetypeMixer.IDeckParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.6;
  const depth: M = input.depth ?? 0.48;
  const thickness: M = input.thickness ?? 0.04;
  const deckMatter = { material: input.material ?? "ceramic", weight: { type: "measured" as const, kg: 12 } };
  const slab = AutoMovieArchetypeBlock.part({ matter: deckMatter, width, height: thickness, depth });
  const defaultMixer = AutoMovieArchetypeBlock.part({
    matter: { material: "brass", weight: { type: "measured" as const, kg: 1.5 } },
    width: 0.048,
    height: 0.16,
    depth: 0.048,
  });
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const top = AutoMovieArchetypeContact.top({
    width,
    depth,
    frame: up,
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const slabLeaf = AutoMovieArchetypePart.leaf({
    element: slab.element,
    ports: { ...slab.ports, top: AutoMovieArchetypeLocalFrame.port(up, "both") },
    sites: { top },
  });
  const mixerUse =
    input.mixer === undefined
      ? AutoMovieArchetypePart.use(defaultMixer)
      : "part" in input.mixer
        ? input.mixer
        : AutoMovieArchetypePart.use(input.mixer);
  return AutoMovieArchetypePart.assemble({
    base: "deck",
    uses: {
      deck: AutoMovieArchetypePart.use(slabLeaf),
      mixer: mixerUse,
    },
    joins: {
      mixerOnDeck: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("deck", "top"),
        AutoMovieArchetypePart.ref("mixer", "base"),
      ),
    },
    controls: input.hasStream === true ? { pouring: AutoMovieArchetypePart.ref("mixer", "pouring") } : {},
    ports: {
      base: AutoMovieArchetypePart.ref("deck", "base"),
      top: AutoMovieArchetypePart.ref("deck", "top"),
    },
    sites: { top: AutoMovieArchetypePart.ref("deck", "top") },
  });
}
