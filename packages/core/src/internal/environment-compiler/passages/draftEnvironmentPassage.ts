import type {
  IAutoMovieEnvironmentPassage,
  IAutoMovieSurface,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MODEL_ACOUSTIC } from "../../model-compiler/properties/MODEL_ACOUSTIC";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import type { IEnvironmentDraft } from "../IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import type { IEnvironmentNeed } from "../IEnvironmentNeed";
import type { IEnvironmentPlacement } from "../IEnvironmentPlacement";
import type { IEnvironmentScope } from "../IEnvironmentScope";
import type { IEnvironmentStep } from "../IEnvironmentStep";
import { admitEnvironmentFinish } from "../admitEnvironmentFinish";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import { keyEnvironmentResult } from "../keyEnvironmentResult";
import type { IPassagePlan } from "./IPassagePlan";
import { buildPassageLeg } from "./buildPassageLeg";
import { landPassage } from "./landPassage";
import { planPassage } from "./planPassage";

/**
 * Draft a bridge, ramp or flight between two anchors of other entries, which
 * alone place it.
 *
 * `fit` keeps the two ends of `createPassage` of automovie `aae68a6b2c`
 * (`building-construction/passageLanding.ts`): a fitted end needs an opening's
 * clear section and is refused without one, and a plain one lands on its anchor.
 */
export function draftEnvironmentPassage(
  content: IAutoMovieEnvironmentPassage,
  { report }: IEnvironmentDraftContext,
): IEnvironmentDraft | null {
  const { form, width, headroom, finish } = content;
  let fitValid: boolean = true;
  const fit: Set<string> = new Set();
  for (const [at, end] of (content.fit ?? []).entries()) {
    const value: unknown = end;
    if (value !== "from" && value !== "to") {
      fitValid = false;
      report({
        kind: "parameter",
        axis: `fit.${at}`,
        value,
        reason: `"${String(value)}" is no end of a passage`,
        fix: 'state "from" or "to"',
      });
      continue;
    }
    if (fit.has(value)) {
      fitValid = false;
      report({
        kind: "parameter",
        axis: `fit.${at}`,
        value,
        reason: `the end "${value}" is listed twice`,
        fix: "state each end once",
      });
      continue;
    }
    fit.add(value);
  }
  const formType: unknown = form.type;
  const validForm: boolean =
    formType === "bridge" || formType === "ramp" || formType === "stairs";
  if (!validForm)
    report({
      kind: "parameter",
      axis: "form.type",
      value: formType,
      reason: `"${String(formType)}" is no passage form`,
      fix: 'state "bridge", "ramp" or "stairs"',
    });
  const sizes: (readonly [
    path: string,
    value: number | undefined,
    unit: string,
    optional: boolean,
  ])[] = [
    ["width", width, "m", false],
    ["headroom", headroom, "m", true],
    ...(form.type === "bridge" || form.type === "ramp"
      ? [["form.thickness", form.thickness, "m", false] as const]
      : []),
    ...(form.type === "ramp"
      ? [["form.maximumSlope", form.maximumSlope, "", true] as const]
      : []),
  ];
  const admitted: boolean[] = sizes.map(
    ([path, value, unit, optional]): boolean =>
      (optional && value === undefined) ||
      admitEnvironmentNumber(
        path,
        value as number,
        { minimum: 0, maximum: null, unit, open: "minimum" },
        report,
      ),
  );
  if (!validForm) admitted.push(false);
  if (!fitValid) admitted.push(false);
  admitted.push(admitEnvironmentFinish(finish, "finish", report));
  if (admitted.includes(false)) return null;
  return { anchors: new Map(), expand };

  function expand({
    entry,
    name,
    drafted,
    report: refuse,
  }: IEnvironmentScope): IEnvironmentStep[] {
    const origin: string = keyEnvironmentResult("anchor", entry);
    const own: string = keyEnvironmentResult("own", entry);
    const isOpening = (end: "from" | "to"): boolean =>
      drafted(`${content[end]}/clear/left`);
    const openings: ("from" | "to")[] = (["from", "to"] as const).filter(
      (end): boolean => (content.fit ?? ["from", "to"]).includes(end) && isOpening(end),
    );
    const landings: IEnvironmentStep[] = (["from", "to"] as const).map(
      (end): IEnvironmentStep => {
        const needs: IEnvironmentNeed[] = (
          openings.includes(end)
            ? ["left", "right", "head"].map(
                (edge): string => `${content[end]}/clear/${edge}`,
              )
            : [content[end]]
        ).map(
          (anchor): IEnvironmentNeed => ({
            id: keyEnvironmentResult("anchor", anchor),
            path: end,
          }),
        );
        return {
          id: `${origin}/${end}`,
          needs,
          run: (read): IAutoMovieTransform | undefined => {
            if (content.fit?.includes(end) === true && !isOpening(end)) {
              refuse({
                kind: "parameter",
                axis: end,
                value: content[end],
                reason: `"${content[end]}" is no opening with a clear passage`,
                fix: "name an opening's anchor, or land on the anchor without fitting it",
              });
              return undefined;
            }
            const [left, right, head] = needs.map(
              ({ id }): IAutoMovieTransform => read(id),
            );
            return right === undefined || head === undefined
              ? left
              : landPassage(content, end, left!, right, head, refuse);
          },
        };
      },
    );
    return [
      ...landings,
      {
        id: own,
        needs: landings.map(({ id }) => ({ id, path: "from" })),
        run: (read): IPassagePlan | undefined =>
          planPassage(
            content,
            read(`${origin}/from`),
            read(`${origin}/to`),
            openings,
            refuse,
          ),
      },
      {
        id: origin,
        needs: [{ id: own, path: "from" }],
        run: (read): IAutoMovieTransform => read<IPassagePlan>(own).foot,
      },
      {
        id: keyEnvironmentResult("form", entry),
        needs: [own, `${origin}/from`, `${origin}/to`].map((id) => ({
          id,
          path: "from",
        })),
        run: (read): IEnvironmentForm =>
          publish(name, read(own), [
            read(`${origin}/from`),
            read(`${origin}/to`),
          ]),
      },
    ];
  }

  function publish(
    name: string,
    { foot, legs }: IPassagePlan,
    ends: readonly IAutoMovieTransform[],
  ): IEnvironmentForm {
    const place: (local: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint(
      { position: foot.translation, rotation: foot.rotation },
    );
    const acoustic =
      finish.material === undefined ? null : MODEL_ACOUSTIC[finish.material];
    const surfaces: IAutoMovieSurface[] = legs.map((leg): IAutoMovieSurface => {
      const level: boolean = leg.fromHeight === leg.toHeight;
      const corner = (side: 1 | -1, end: boolean): IAutoMovieVector3 =>
        place({
          x: (side * width) / 2,
          y: end ? leg.toHeight : leg.fromHeight,
          z: end ? leg.to : leg.from,
        });
      const polygon: IAutoMovieVector3[] = [
        corner(-1, false),
        corner(-1, true),
        corner(1, true),
        corner(1, false),
      ];
      return {
        id: `${name}/${leg.name}`,
        kind: level ? "platform" : "ramp",
        polygon,
        anchor: polygon[0]!,
        ...(level ? {} : { rampTo: polygon[1]! }),
        ...(acoustic === null ? {} : { acoustic }),
      };
    });
    return {
      placements: legs.map(
        (leg): IEnvironmentPlacement => ({
          node: `${name}/${leg.name}`,
          model: buildEnvironmentSolid(form.type, form.type, finish, [
            {
              id: "solid",
              geometry: { type: "mesh", mesh: buildPassageLeg(leg, width) },
              transform: null,
            },
          ]),
          frame: foot,
        }),
      ),
      spaces: [
        { id: name, surfaces, walkable: surfaces.map(({ id }): string => id) },
      ],
      routes: [
        {
          id: name,
          waypoints: ends.map(({ translation: { x, z } }) => ({ x, z })),
          allowedFormationWidth: width,
        },
      ],
    };
  }
}
