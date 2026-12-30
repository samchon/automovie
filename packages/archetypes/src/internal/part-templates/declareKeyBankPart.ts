import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeKeyBank } from "../../models/music/AutoMovieArchetypeKeyBank";
import { AutoMovieArchetypeKeyField as Field } from "../../templates/AutoMovieArchetypeKeyField";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { partPort } from "./partPort";

/**
 * Declare a keyed repeated bank of control keys on one bed, plus optional independent pedals.
 */
export function declareKeyBankPart(
  params: AutoMovieArchetypeKeyBank.IBankParams,
): IAutoMoviePartAssembly {
  const bedPorts: Record<string, IAutoMoviePartPort> = {
    base: partPort([0, 0, 0], "base"),
  };
  const copies: Field.ICopy[] = params.keys.map(({ x, y = 0, z = 0, ...copy }) => {
    const slot = `slot:${copy.key}`;
    bedPorts[slot] = partPort([x, y, z], "support");
    return { ...copy, at: A.ref("bed", slot) };
  });
  const pedals: IAutoMoviePartAssembly.IVariant[] = [];
  for (const { name, x, y, z, part } of params.pedals ?? []) {
    const mount = `pedalMount:${name}`;
    bedPorts[mount] = partPort([x, y, z], "support");
    const use = asPartUse(part);
    const demand = use.slot?.demand;
    // Separate rows keep collisions with the bed, keys and other pedals visible to the compiler.
    pedals.push({
      when: [],
      uses: {
        [name]: {
          ...use,
          slot: {
            ...use.slot,
            demand: {
              ...demand,
              mount: "base",
              controls: { ...demand?.controls, depress: { unit: "degrees" } },
              sites: { push: {}, ...demand?.sites },
            },
          },
        },
      },
      joins: { [`pedal:${name}`]: A.fixed(A.ref("bed", mount), A.ref(name, "base")) },
      controls: { [name]: A.ref(name, "depress") },
      sites: { [name]: A.ref(name, "push") },
    });
  }
  const field = Field.part({
    base: "bed",
    body: A.frame(bedPorts, {
      keybed: {
        frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "rectangle", width: params.bedWidth, depth: params.bedDepth },
      },
    }),
    keys: { keys: { type: "pressed", part: params.keyPart, copies } },
    publish: {
      ports: { base: A.ref("bed", "base") },
      sites: { keybed: A.ref("bed", "keybed") },
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    },
  });
  return pedals.length === 0
    ? field
    : A.assemble({ ...field, variants: [...(field.variants ?? []), ...pedals] });
}
