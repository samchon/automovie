# Render materials and shadow coverage

[Campaign #5175](https://github.com/samchon/automovie/issues/5175) keeps authoring data independent of Three. Physical materials, GPU programs and WebGL2 draws belong to the renderer.

## Volume attenuation

[#5179](https://github.com/samchon/automovie/issues/5179) adds `volumeAttenuation` to a transmissive opaque material with positive thickness. Give `color` as the linear RGB fractions of white light remaining at `distance` metres. For example, a green fraction of 0.5 at 0.02 m gives 0.25 at 0.04 m. Omit the field for a clear medium. No unbounded numeric value enters the serialized material.

[KHR_materials_volume](https://github.com/KhronosGroup/glTF/blob/f6925ecaa292418b810369de31949e898e81a467/extensions/2.0/Khronos/KHR_materials_volume/README.md#attenuation) defines the distance law. The green thickness texel scales the authored thickness before [Three's transmission calculation](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/shaders/ShaderChunk/transmission_pars_fragment.glsl.js). A zero channel blocks that wavelength over positive distances. The renderer handles zero travel before evaluating the logarithm and masks blocked channels to avoid undefined arithmetic. Raster transmission estimates travel from the current view. It cannot follow arbitrary refracted paths. Import support is unchanged.

## Directional coverage

[#5180](https://github.com/samchon/automovie/issues/5180) adds `shadow.directional` with a world-space anchor and signed left, right, bottom and top limits in metres. Near and far measure distance along the light direction. Move the anchor to cover a distant subject before increasing map resolution. One map still serves the light.

[LightShadow.updateMatrices](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/lights/LightShadow.js) reads the light and target each draw. The adapter projects the world anchor into the current parent frame before composing the local matrix. The target stays one unit down local negative Z. The observer's camera plays no role. Resetting the declaration restores the original placement path and the default ten-metre window.

## Shader identity and cutouts

[#5181](https://github.com/samchon/automovie/issues/5181) treats a patch's key as its logical name. Change its revision whenever emitted source or defines change. Keep uniform values in mutable cells. Registering a replacement moves it to the end. UTF-16 escaping distinguishes a literal plus from a patch boundary and protects the comma delimiter in [WebGLPrograms](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/webgl/WebGLPrograms.js). [WebGLRenderer.getProgram](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/WebGLRenderer.js) skips the compile callback for a cached program. Weak references let a replacement rebind live uniform tables without retaining released textures. Existing wear, overlay and procedural variants already key their source branches. Skinning and formation variants use fixed shaders with per-draw inputs.

[#5182](https://github.com/samchon/automovie/issues/5182) retains opacity, map transforms, vertex alpha and alpha map coverage. Equality with the cutoff survives. The [normal shader](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/shaders/ShaderLib/meshnormal.glsl.js) needs explicit discard chunks. Each mask owns independent normal-pass uniforms. Variants borrow textures and retire when absent from the next draw or when the stage closes. Unmasked scenes without deformation retain the shared normal override.

[WebGLShadowMap](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/webgl/WebGLShadowMap.js) selects depth or distance materials before the mesh callback. The callback composes with existing vertex hooks, supplies the group's opacity and refreshes uniforms when consecutive groups share a projection. A constant mask resolves in float32 before drawing. Geometric ray hits do not establish pixel coverage.

## Verification

The baseline [test run](https://github.com/samchon/automovie/actions/runs/49431912189) predates these changes. Verify staging and validation in core, then material, environment, deformation and film suites in render. Run `pnpm --filter '@automovie/test' test --include test_integration_render_coverage` and the independent `test_integration_skin_readback` in batch verification. The browser scenario uses interior pixels, a linear target and no tone mapping. Check the clipped receiver, opacity threshold, transformed map, grouped card, sparse eight-influence pose, formation cycle, late patch replacement and transmittance. Runtime results and GPU resource stability remain unverified.
