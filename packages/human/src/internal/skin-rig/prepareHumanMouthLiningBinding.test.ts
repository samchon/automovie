import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { humanMouthContactAt } from "../head/mouth/humanMouthContactAt";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { prepareHumanMouthLiningBinding } from "./prepareHumanMouthLiningBinding";

describe("prepareHumanMouthLiningBinding", (): void => {
  const mouth: IAutoMovieHumanOralAnatomy = createHumanSkinTubeFace().mouth;
  const bind = prepareHumanMouthLiningBinding(mouth);
  const right = (jaw: "upper" | "lower"): IAutoMovieHumanToothPlacement[] =>
    mouth.teeth.filter(
      (t: IAutoMovieHumanToothPlacement): boolean =>
        t.jaw === jaw && t.neck[2] > 0,
    );
  const lingual = (t: IAutoMovieHumanToothPlacement): number =>
    t.neck[0] - (t.out[0] * t.crown.depth) / 2;
  // Half the fornix's height over the contact line, above or below the plane.
  const contact: number = humanMouthContactAt(mouth, 0);
  const above: number =
    contact + (mouth.vestibule.y + mouth.vestibule.up - mouth.contact[0]!) / 2;
  const below: number =
    contact - (mouth.contact[0]! - (mouth.vestibule.y - mouth.vestibule.down)) / 2;
  const [upperCentral] = right("upper");
  const [lowerCentral] = right("lower");

  test("binds the palate behind the upper incisors to the head and the floor behind the lower ones to the jaw", (): void => {
    assert.deepEqual(bind([lingual(upperCentral!) - 3, above, 0]), {
      share: 0,
      bound: true,
    });
    assert.deepEqual(bind([lingual(lowerCentral!) - 3, below, 0]), {
      share: 1,
      bound: true,
    });
  });

  test("leaves the vestibule before the arches and the cheek behind the last molar free", (): void => {
    const labial: number =
      upperCentral!.neck[0] + (upperCentral!.out[0] * upperCentral!.crown.depth) / 2;
    assert.equal(bind([labial + 1, above, 0]).bound, false);
    const molars: IAutoMovieHumanToothPlacement[] = right("upper");
    const last: IAutoMovieHumanToothPlacement = molars[molars.length - 1]!;
    assert.equal(bind([last.neck[0] - 8, above, last.neck[2] + 4]).bound, false);
  });

  test("closure-prepare guard: skips mouth, contact, vestibule and teeth reads after prepare and isolates caller mutations", (): void => {
    const fresh: IAutoMovieHumanOralAnatomy = createHumanSkinTubeFace().mouth;
    const contactCopy: number[] = [...fresh.contact];
    const vestibuleCopy: IAutoMovieHumanOralAnatomy["vestibule"] = {
      ...fresh.vestibule,
    };
    const teethCopy: IAutoMovieHumanToothPlacement[] = fresh.teeth.map(
      (t: IAutoMovieHumanToothPlacement): IAutoMovieHumanToothPlacement => ({
        ...t,
        neck: [...t.neck] as [number, number, number],
        along: [...t.along] as [number, number, number],
        out: [...t.out] as [number, number, number],
        crown: { ...t.crown },
      }),
    );

    let mouthReads: number = 0;
    let contactReads: number = 0;
    let vestibuleReads: number = 0;
    let toothReads: number = 0;
    const trackedContact: number[] = new Proxy(contactCopy, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++contactReads;
        return Reflect.get(target, prop, target);
      },
    });
    const trackedVestibule: IAutoMovieHumanOralAnatomy["vestibule"] = new Proxy(
      vestibuleCopy,
      {
        get(
          target: IAutoMovieHumanOralAnatomy["vestibule"],
          prop: string | symbol,
        ): unknown {
          if (typeof prop === "string") ++vestibuleReads;
          return Reflect.get(target, prop, target);
        },
      },
    );
    const trackedTeeth: IAutoMovieHumanToothPlacement[] = new Proxy(teethCopy, {
      get(
        target: IAutoMovieHumanToothPlacement[],
        prop: string | symbol,
      ): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++toothReads;
        return Reflect.get(target, prop, target);
      },
    });
    const trackedMouth: IAutoMovieHumanOralAnatomy = new Proxy(
      {
        ...fresh,
        contact: trackedContact,
        vestibule: trackedVestibule,
        teeth: trackedTeeth,
      },
      {
        get(
          target: IAutoMovieHumanOralAnatomy,
          prop: string | symbol,
        ): unknown {
          if (
            prop === "contact" ||
            prop === "width" ||
            prop === "cant" ||
            prop === "vestibule" ||
            prop === "teeth"
          )
            ++mouthReads;
          return Reflect.get(target, prop, target);
        },
      },
    );

    const boundQuery: ReturnType<typeof prepareHumanMouthLiningBinding> =
      prepareHumanMouthLiningBinding(trackedMouth);
    const mouthAfter: number = mouthReads;
    const contactAfter: number = contactReads;
    const vestibuleAfter: number = vestibuleReads;
    const toothAfter: number = toothReads;
    assert.ok(mouthAfter > 0 && contactAfter > 0);
    assert.ok(vestibuleAfter > 0 && toothAfter > 0);

    // Snapshot isolation: mutate every source array/object after preparation.
    contactCopy.fill(-999);
    vestibuleCopy.x = -999;
    vestibuleCopy.sweep = 999;
    for (const t of teethCopy) {
      t.neck[0] = -999;
      t.neck[1] = -999;
    }
    teethCopy.length = 0;

    const labialUpper: number =
      upperCentral!.neck[0] +
      (upperCentral!.out[0] * upperCentral!.crown.depth) / 2;
    const probes: readonly {
      point: readonly [number, number, number];
      expected: { share: 0 | 1; bound: boolean };
    }[] = [
      {
        point: [lingual(lowerCentral!) - 3, below, 0],
        expected: { share: 1, bound: true },
      },
      {
        point: [labialUpper + 1, above, 0],
        expected: { share: 0, bound: false },
      },
      {
        point: [lingual(upperCentral!) - 3, above, 0],
        expected: { share: 0, bound: true },
      },
      {
        point: [
          upperCentral!.neck[0],
          upperCentral!.neck[1] + 1,
          upperCentral!.neck[2],
        ],
        expected: { share: 0, bound: true },
      },
      {
        point: [labialUpper + 5, below, 0],
        expected: { share: 1, bound: false },
      },
    ];
    const firstResult: { share: 0 | 1; bound: boolean } = boundQuery(
      probes[0]!.point,
    );
    for (const probe of probes) {
      const actual: { share: 0 | 1; bound: boolean } = boundQuery(probe.point);
      assert.deepEqual(actual, probe.expected);
    }
    // Output non-aliasing and signed-zero lateral parity (-0 vs +0).
    const posZero: { share: 0 | 1; bound: boolean } = boundQuery([
      lingual(upperCentral!) - 3,
      above,
      0,
    ]);
    const negZero: { share: 0 | 1; bound: boolean } = boundQuery([
      lingual(upperCentral!) - 3,
      above,
      -0,
    ]);
    assert.notEqual(posZero, firstResult);
    assert.notEqual(posZero, negZero);
    posZero.bound = false;
    assert.deepEqual(negZero, { share: 0, bound: true });
    assert.deepEqual(boundQuery([lingual(upperCentral!) - 3, above, 0]), {
      share: 0,
      bound: true,
    });

    assert.equal(mouthReads, mouthAfter);
    assert.equal(contactReads, contactAfter);
    assert.equal(vestibuleReads, vestibuleAfter);
    assert.equal(toothReads, toothAfter);
  });
});
