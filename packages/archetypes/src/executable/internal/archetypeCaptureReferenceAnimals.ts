import type { IAutoMovieResult } from "@automovie/interface";

import { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import type { IQuadrupedProportionsRay } from "../../internal/quadruped-anatomy/IQuadrupedProportionsRay";
import { buildCamelBody } from "../../internal/quadruped-anatomy/buildCamelBody";
import { buildDeerBody } from "../../internal/quadruped-anatomy/buildDeerBody";
import { buildOxBody } from "../../internal/quadruped-anatomy/buildOxBody";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * The ox, the camel and the deer, bare and with their equipment.
 *
 * @returns The bare and the equipped panel by their subject names.
 */
export function archetypeCaptureReferenceAnimals(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  return {
    "reference-quadrupeds": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ox: ox(),
        camel: camel(),
        deer: deer(),
      }),
    "equipped-quadrupeds": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        "yoked-packed-led-ox": equippedOx(),
        "packed-led-camel": equippedCamel(),
        "led-deer": equippedDeer(),
      }),
  };

  function ox(): Extract<ReturnType<typeof AutoMovieArchetypeOx.create>, IAutoMovieResult.ISuccess<unknown>>["value"] {
    return requireArchetypeFixture(
      AutoMovieArchetypeOx.create(AutoMovieArchetypeOx.REFERENCE, 73),
    );
  }

  function camel(): Extract<ReturnType<typeof AutoMovieArchetypeCamel.create>, IAutoMovieResult.ISuccess<unknown>>["value"] {
    return requireArchetypeFixture(
      AutoMovieArchetypeCamel.create(AutoMovieArchetypeCamel.REFERENCE, 73),
    );
  }

  function deer(): Extract<ReturnType<typeof AutoMovieArchetypeDeer.create>, IAutoMovieResult.ISuccess<unknown>>["value"] {
    return requireArchetypeFixture(
      AutoMovieArchetypeDeer.create(AutoMovieArchetypeDeer.REFERENCE, 73),
    );
  }

  function equippedOx(): Extract<ReturnType<typeof AutoMovieArchetypeOx.create>, IAutoMovieResult.ISuccess<unknown>>["value"] {
    const fit: IFit = measure(buildOxBody(), ox().dimensions);

    // Explicit gallery dimensions derived from the animal's own, not maker or population data.
    const beam: number = fit.neckRadius / 8;
    return requireArchetypeFixture(
      AutoMovieArchetypeOx.create(
        {
          ...AutoMovieArchetypeOx.REFERENCE,
          lead: lead(fit),
          equipment: {
            pack: pack(fit),
            yoke: {
              width: 4 * fit.neckRadius,
              radius: beam,
              neckAt: fit.neck / 2,
              clearance: beam,
              hook: {
                radius: beam / 2,
                opening: fit.neckRadius,
                depth: fit.neckRadius / 2,
              },
            },
          },
        },
        73,
      ),
    );
  }

  function equippedCamel(): Extract<ReturnType<typeof AutoMovieArchetypeCamel.create>, IAutoMovieResult.ISuccess<unknown>>["value"] {
    const fit: IFit = measure(
      buildCamelBody("mauritanian-adult-female"),
      camel().dimensions,
    );
    return requireArchetypeFixture(
      AutoMovieArchetypeCamel.create(
        {
          ...AutoMovieArchetypeCamel.REFERENCE,
          lead: lead(fit),
          equipment: { pack: pack(fit) },
        },
        73,
      ),
    );
  }

  function equippedDeer(): Extract<ReturnType<typeof AutoMovieArchetypeDeer.create>, IAutoMovieResult.ISuccess<unknown>>["value"] {
    const bare: ReturnType<typeof deer> = deer();
    return requireArchetypeFixture(AutoMovieArchetypeDeer.create(
      {
        ...AutoMovieArchetypeDeer.REFERENCE,

        // This number now declares complete authored model kilograms, rather than a measured bare/equipment sum.
        mass: bare.dimensions.mass!,
        lead: lead(measure(buildDeerBody("boso-adult-male"), bare.dimensions)),
      },
      73,
    ));
  }
}

/** The animal's own sizes its equipment is cut to, metres. */
interface IFit {
  /** Length of the neck. */
  neck: number;

  /** Radius of the neck. */
  neckRadius: number;

  /** Length of the trunk between the shoulder and the hip joints. */
  trunk: number;

  /** Half width of the barrel. */
  across: number;

  /** Half depth of the barrel. */
  along: number;
}

/** The ox, the camel and the deer state their necks by a length and a pitch. */
function measure(
  body: AutoMovieArchetypeQuadrupedBody.IBody,
  dimensions: Readonly<
    Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
  >,
): IFit {
  const withers: number = dimensions.withersHeight!;
  const girth: number = dimensions.girth!;
  return {
    neck: (body.head.poll as IQuadrupedProportionsRay).length * withers,
    neckRadius: body.neck.radius * withers,
    trunk: body.lengths.trunk * withers,
    across: body.section.across * girth,
    along: body.section.along * girth,
  };
}

/*
 * Authored inspection collar/lead ratios fit the neck; they are not maker
 * dimensions.
 */
function lead(fit: IFit): AutoMovieArchetypeQuadrupedLead.IParams {
  return {
    width: fit.neck / 8,
    thickness: fit.neckRadius / 16,
    leadLength: fit.along * 2,
    leadRadius: fit.neckRadius / 32,
  };
}

/*
 * Explicit gallery pack dimensions use the free trunk span, barrel and neck
 * footprint: the pads' thickness from the barrel's half-width, their upright
 * width from its half-depth.
 */
function pack(fit: IFit): AutoMovieArchetypeQuadrupedEquipment.IPack {
  const length: number = (fit.trunk - 2 * fit.neckRadius) / 2;
  const thickness: number = fit.across / 8;
  return {
    length,
    width: fit.along / 2,
    thickness,
    railRadius: thickness / 4,
    clearance: thickness,
    hook: { radius: thickness / 8, opening: length / 4, depth: length / 8 },
  };
}
