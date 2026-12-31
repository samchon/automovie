import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const DOWN_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [1, 0, 0, 0]);
const PLASTIC = AutoMovieArchetypeMatter.weighed("plastic");

/**
 * One key of a bank: its `base` is the middle of its lower back edge, `press` lowers it and
 * `face` is where a finger meets it.
 */
export function declarePianoKeyPart(
  sizes: {
    readonly step: Measure;
    readonly gap: Measure;
    readonly dip: Measure;
    readonly white: Measure;
    readonly keyLength: Measure;
    readonly blackLength: Measure;
    readonly blackWidth: Measure;
    readonly blackRise: Measure;
  },
  cut: { readonly left: boolean; readonly right: boolean } | null,
): IAutoMoviePartAssembly {
  const { step, gap, dip, white, keyLength, blackLength, blackWidth, blackRise } = sizes;
  const sum = (...terms: Measure[]): Measure =>
    terms.length === 1 ? terms[0]! : AutoMovieArchetypeMeasure.sum([terms[0]!, terms[1]!, ...terms.slice(2)]);
  const half = (value: Measure): Measure => AutoMovieArchetypeMeasure.product([0.5, value]);
  const mid = (from: Measure, to: Measure): Measure => half(sum(from, to));
  const full = AutoMovieArchetypeMeasure.difference(step, gap);
  const loss = half(sum(blackWidth, gap));
  const shoulder = sum(blackLength, gap);
  const tall = sum(white, blackRise);
  const cutLeft = cut?.left ? loss : 0;
  const cutRight = cut?.right ? loss : 0;
  const shift = half(AutoMovieArchetypeMeasure.difference(cutLeft, cutRight));
  const uses: Record<string, IAutoMoviePartUse> = {
    slot: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
      track: AutoMovieArchetypeLocalFrame.port(DOWN_FRAME, "support"),
    })),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    press: AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("slot", "track"),
      AutoMovieArchetypePart.ref("press", "root"),
      [0, dip],
    ),
  };
  const pressPorts: Record<string, ReturnType<typeof AutoMovieArchetypeLocalFrame.port>> = {
    root: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const addRun = (
    name: string,
    width: Measure,
    height: Measure,
    from: Measure,
    to: Measure,
    x: Measure = 0,
  ): void => {
    const depth = AutoMovieArchetypeMeasure.difference(to, from);
    const centreZ = mid(from, to);
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...PLASTIC,
        color: cut === null ? "#181a1d" : "#f2efe8",
        shape: { type: "box", width, height, depth },
        weight: { type: "allocated", density: 1200 },
      },
      ports: {
        mount: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.quaternion(
            [AutoMovieArchetypeMeasure.product([-1, x]), half(AutoMovieArchetypeMeasure.product([-1, height])), AutoMovieArchetypeMeasure.product([-1, centreZ])],
            [0, 0, 0, 1],
          ),
          "base",
        ),
      },
    }));
    pressPorts[`piece:${name}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([x, half(height), centreZ], [0, 0, 0, 1]),
      "support",
    );
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("press", `piece:${name}`),
      AutoMovieArchetypePart.ref(name, "mount"),
    );
  };
  const face = (
    width: Measure,
    height: Measure,
    from: Measure,
    to: Measure,
    inset?: Measure,
  ): Site => AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, mid(from, to)], [0, 1, 0], [1, 0, 0]),
    width,
    depth: inset === undefined
      ? AutoMovieArchetypeMeasure.difference(to, from)
      : AutoMovieArchetypeMeasure.difference(
        AutoMovieArchetypeMeasure.difference(to, from),
        AutoMovieArchetypeMeasure.product([2, inset]),
      ),
    material: "plastic",
  });

  let faceSite: Site;
  if (cut === null) {
    addRun("key", blackWidth, tall, 0, blackLength);
    faceSite = face(blackWidth, tall, 0, blackLength);
  } else if (!cut.left && !cut.right) {
    addRun("key", full, white, 0, keyLength);
    faceSite = face(full, white, blackLength, keyLength);
  } else {
    addRun("key", full, white, shoulder, keyLength);
    addRun(
      "tail",
      AutoMovieArchetypeMeasure.difference(full, sum(cutLeft, cutRight)),
      white,
      0,
      shoulder,
      shift,
    );
    faceSite = face(full, white, blackLength, keyLength, gap);
  }
  pressPorts.face = AutoMovieArchetypeLocalFrame.port(faceSite.frame, "support");
  uses.press = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(pressPorts, { face: faceSite }));

  return AutoMovieArchetypePart.assemble({
    base: "slot",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("slot", "base"), face: AutoMovieArchetypePart.ref("press", "face") },
    sites: { face: AutoMovieArchetypePart.ref("press", "face") },
    controls: { press: { joint: "press" } },
  });
}
