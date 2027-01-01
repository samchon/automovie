import type {
  IAutoMovieCompiledModel,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { invertFrame } from "../model-runtime/invertFrame";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IPartLineSpec } from "./IPartLineSpec";

/**
 * Lower a compiled subtree line specification into a root `IAutoMovieCompiledModel.ILine`
 * referencing root coordinates, a carrying part on a moving link, or a point site for an
 * empty moving link.
 */
export function finalizePartLine(
  spec: IPartLineSpec,
  rootLink: string,
  linkFrames: ReadonlyMap<string, IAutoMovieTransform>,
  partsByLink: ReadonlyMap<string, readonly string[]>,
  partRestById: Pick<ReadonlyMap<string, IAutoMovieTransform>, "get">,
  ensureAnchorSite: (anchor: IPartLineSpec.IAnchor) => string,
): IAutoMovieCompiledModel.ILine {
  const resolveEnd = (
    anchor: IPartLineSpec.IAnchor,
  ): {
    readonly end: IAutoMovieCompiledModel.ILineEnd;
    readonly dirRotation: IAutoMovieQuaternion;
  } => {
    const offsetPoint = (frame: IAutoMovieTransform): IAutoMovieVector3 =>
      anchor.offset
        ? preparePoint({ position: frame.translation, rotation: frame.rotation })({
            x: anchor.offset[0],
            y: anchor.offset[1],
            z: anchor.offset[2],
          })
        : frame.translation;

    if (anchor.link === rootLink) {
      return {
        end: {
          type: "part",
          part: null,
          at: offsetPoint(anchor.portFrame),
        },
        dirRotation: anchor.portFrame.rotation,
      };
    }
    const carrierPartId: string | undefined = partsByLink.get(anchor.link)?.[0];
    if (carrierPartId !== undefined) {
      const partRest: IAutoMovieTransform =
        partRestById.get(carrierPartId) ?? identity();
      const linkRest: IAutoMovieTransform =
        linkFrames.get(anchor.link) ?? identity();
      const portRest: IAutoMovieTransform = compose(linkRest, anchor.portFrame);
      const portInPart: IAutoMovieTransform = compose(
        invertFrame(partRest),
        portRest,
      );
      return {
        end: {
          type: "part",
          part: carrierPartId,
          at: offsetPoint(portInPart),
        },
        dirRotation: portInPart.rotation,
      };
    }
    const siteId: string = ensureAnchorSite(anchor);
    return {
      end: {
        type: "affordance",
        affordance: siteId,
      },
      dirRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  };

  const fromResolved = resolveEnd(spec.from);
  const toResolved = resolveEnd(spec.to);
  return {
    id: spec.partId,
    from: fromResolved.end,
    to: toResolved.end,
    ...(spec.through && spec.through.length > 0
      ? {
          through: spec.through.map((pass): IAutoMovieCompiledModel.ILinePass => {
            const pResolved = resolveEnd(pass.at);
            return {
              at: pResolved.end,
              round: pass.round
                ? {
                    ...pass.round,
                    axis:
                      pass.round.axis !== null
                        ? rotateVector(pResolved.dirRotation, pass.round.axis)
                        : null,
                    side:
                      pass.round.side !== null
                        ? rotateVector(pResolved.dirRotation, pass.round.side)
                        : null,
                    ...(pass.round.drive !== undefined
                      ? { drive: { ...pass.round.drive } }
                      : {}),
                  }
                : null,
            };
          }),
        }
      : {}),
    ...(spec.hangs !== undefined ? { hangs: spec.hangs } : {}),
    radius: spec.radius,
    section:
      spec.section !== null
        ? {
            ...spec.section,
            across: rotateVector(fromResolved.dirRotation, spec.section.across),
          }
        : null,
    length: spec.length,
    matter: spec.matter,
    ...(spec.deviation !== undefined ? { deviation: spec.deviation } : {}),
  };
}
