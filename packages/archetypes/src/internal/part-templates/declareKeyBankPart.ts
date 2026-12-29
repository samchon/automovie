import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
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
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const controls: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  for (const { name, x, y, z, part } of params.pedals ?? []) {
    const mount = `pedalMount:${name}`;
    bedPorts[mount] = partPort([x, y, z], "support");
    uses[name] = asPartUse(part);
    joins[`pedal:${name}`] = A.fixed(A.ref("bed", mount), A.ref(name, "base"));
    controls[name] = A.ref(name, "depress");
    sites[name] = A.ref(name, "push");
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
  if (!params.pedals?.length) return field;
  return A.assemble({
    ...field,
    uses: { ...field.uses, ...uses },
    joins: { ...field.joins, ...joins },
    controls: { ...field.controls, ...controls },
    sites: { ...field.sites, ...sites },
  });
}
