import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { constructRegisteredHuman } from "../registered-construction/constructRegisteredHuman";
import { decodeHumanSkin } from "../skin-rig/archive/decodeHumanSkin";
import { encodeHumanSkin } from "../skin-rig/archive/encodeHumanSkin";
import { bindRegisteredHumanSkin } from "../skin-rig/bindRegisteredHumanSkin";
import { registeredBodyMesh } from "../skin-rig/registeredBodyMesh";
import { humanFinding } from "./humanFinding";
import { humanSkinIdentity } from "./humanSkinIdentity";

type IPreparation = IAutoMovieModelProducts.ISkinPreparation;
type IResult<Value> = IAutoMovieResult<Value, ReturnType<typeof humanFinding>, null>;

// Store the normalized drawing once. The anatomical palette differs only in
// its toe channels. Neither reader closures nor the shared corrective network
// can cross a structured clone and still satisfy the preparation contract.
interface IRegisteredArchive extends IAutoMovieModelProducts.ISkinArchive,
  Pick<IAutoMovieModelProducts.ISkin, "joints" | "meshes"> {
  readonly palette: Pick<IAutoMovieMeshSkin, "joints" | "boneIndices">;
}

interface IQueries {
  skin(context: IAutoMovieCompilerQueryContext, input: IPreparation): IResult<IAutoMovieModelProducts.ISkin>;
  encode(context: IAutoMovieCompilerQueryContext, input: IPreparation): IResult<IAutoMovieModelProducts.ISkinArchive>;
}

export function installModelSkin(registry: IAutoMovieCompilerRegistry): IQueries {
  const query = registry.register<IPreparation, IRegisteredArchive, IAutoMovieModelReader.Finding, "content">({
    name: "human.skin", keying: "content",
    execute: (_context, key) => compile(key.input),
  });
  function skin(context: IAutoMovieCompilerQueryContext, input: IPreparation): IResult<IAutoMovieModelProducts.ISkin> {
    const result: IResult<IRegisteredArchive> = query(context, { type: "content", input });
    if (!result.success) return result;
    const { archive, joints, meshes, palette } = result.value;
    const prepared: IAutoMovieHumanPreparedSkin = decodeHumanSkin(archive, input.identity, archive.byteLength);
    // The decoder reattaches the package's corrective template. Detach it
    // before the drawing and anatomical mesh share the recipient's copy.
    const correctives: IAutoMovieMeshSkinCorrectives | undefined = prepared.bodyMesh.skin?.correctives;
    if (correctives) correctives.network = structuredClone(correctives.network);
    const { model, eyeMeshes, mouthMeshes, constructionDiagnostics, pieceDiagnostics } = prepared;
    return { success: true, value: {
      model, bodyMesh: registeredBodyMesh(prepared.bodyMesh, palette),
      eyeMeshes, mouthMeshes, constructionDiagnostics, pieceDiagnostics,
      skeleton: input.skeleton, bind: input.identity, joints, meshes,
      coordinates: input.construction.detail === "draw" ? null : {
        coordinate: prepared.coordinate, locate: prepared.locate,
      },
    } };
  }
  function encode(context: IAutoMovieCompilerQueryContext, input: IPreparation): IResult<IAutoMovieModelProducts.ISkinArchive> {
    if (humanSkinIdentity(context, input) !== input.identity)
      return {
        success: false, value: null,
        errors: [humanFinding("human.encodeSkin", "reference", ["identity"],
          "the current preparation identity", "The resolved skin inputs have changed.")],
      };
    const result: IResult<IRegisteredArchive> = query(context, { type: "content", input });
    if (!result.success) return {
      ...result, errors: result.errors.map((error) =>
        error.producer === "human.skin" ? { ...error, producer: "human.encodeSkin" } : error),
    };
    // Top-level tracked calls return a detached copy owned by this request.
    const { identity, archive } = result.value;
    return { success: true, value: { identity, archive } };
  }
  return { skin, encode };
}

function compile(input: IPreparation): IResult<IRegisteredArchive> {
  const source: ReturnType<typeof constructRegisteredHuman> = constructRegisteredHuman(input, "human.skin");
  if (!source.success) return source;
  const { identity, construction } = input;
  let binding: ReturnType<typeof bindRegisteredHumanSkin>;
  try {
    binding = bindRegisteredHumanSkin(source.value, identity);
  } catch (error) {
    if (!(error instanceof Error) || error instanceof TypeError || error instanceof ReferenceError) throw error;
    return {
      success: false, value: null,
      errors: [humanFinding("human.skin", "unsupported", ["bind"],
        "a registered binding supporting the requested detail", error.message)],
    };
  }
  const { joints, meshes, bodyMesh } = binding.skin;
  const { joints: names, boneIndices } = bodyMesh.skin!;
  // The synchronous model API has no storage budget. The preparation queue
  // applies the recipient's byte limit before admitting or storing the bytes.
  const archive: Uint8Array<ArrayBuffer> = encodeHumanSkin(binding.prepared, identity, Number.MAX_SAFE_INTEGER, {
    includeCoordinates: construction.detail !== "draw",
  });
  return { success: true, value: { identity, archive, joints, meshes, palette: { joints: names, boneIndices } } };
}
