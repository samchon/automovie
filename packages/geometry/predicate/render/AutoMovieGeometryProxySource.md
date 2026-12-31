# src/render/AutoMovieGeometryProxySource.ts#AutoMovieGeometryProxySource.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/proxy-source/prepareProxySource.ts` takes a compiled model, its number of uses and the estimated cost of a baked picture, and gives bounds, depth, geometry cost, an invalidation digest and the decision whether a bake can pay. It draws nothing.

Geometry owns these results because they are measurements of a compiled model: a bound of its placed vertices, the bytes and triangles of its geometry, whether a part can deform, and a digest of its content. The decision compares those bytes, times the uses, with byte estimates that the caller supplies. The size of an atlas, the bake and its passes stay with Render, whose `src/internal/image-proxy/planImageProxy.ts` weighs an atlas for buffers that it already holds.

Any compiled model is accepted. A model is refused for what its geometry is: empty, attached to a bone, skinned or morphing. The least number of uses, two or more, and all costs are inputs, and no rule reads a name or a subject. The bounds and costs come from `prepareRenderModelInventory`, whose cases in `src/internal/render-inventory/measureRenderModel.test.ts` measure skins, worn materials and meshes with and without indices.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The descriptor holds cost and bounds even for a refused model. No mass, camera, light or picture is computed. An empty model, a moving part and too few uses refuse before the saving is computed.
- Shape construction: Reviewed and applied. [prepareRenderModelInventory.ts](../../src/internal/render-inventory/prepareRenderModelInventory.ts) calls [realizeRenderParts.ts](../../src/internal/render-inventory/realizeRenderParts.ts) once for each model and shares the result with [measureRenderParts.ts](../../src/internal/render-inventory/measureRenderParts.ts) and the bounds reader. P equal copies need one tessellation for cost and bounds, where separate loops would need 2P.
- Spatial queries: Reviewed and applied. `measureModelLocalBounds.ts` visits the placed vertices once and widens the radius outward. Nothing is searched.
- Coupling: Reviewed and applied. The source does not depend on a camera, so one descriptor serves several views. Bake, atlas and upload enter one comparison with the smaller of the full and the stated reference cost.
- Numerical decisions: Reviewed and applied. One exact fraction compares the saving over all uses with the three estimates, because a rounded sum and a rounded product can reverse a narrow result. At least two uses, estimates of at least zero and a positive total that does not overflow are required. A saving that rounds to zero or less, or overflows, admits nothing.
- Approximation: Reviewed and applied. Twice the outward radius bounds the depth along any line of sight. The estimates are the caller's, and the decision is exact for them.

"refuses single-use, cost-unprofitable, and dynamically deformed models while certifying profitable sources" in `src/render/AutoMovieGeometryProxySource.test.ts` covers invalid costs, moving models, low use and eight against sixteen uses. It has not run on the present source, and no independent review has taken place. It also passes `NaN`, which the repository rules forbid a check to test for, and the test stage decides about those inputs. An infinite reference, an overflowing total and nearly equal costs have to be added there.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request realizes each distinct geometry once and names the arrays that copies share by one representative, so their bytes are hashed once. The descriptor then answers any number of views. Its digest covers model identity, geometry, material bindings and definitions, attachments and placements, so an edit of one of them asks for a new descriptor and its undo gives the first digest. Lights and cameras are outside it and enter `certifyView`. Nothing is kept across requests.

- satisfied: true

# src/render/AutoMovieGeometryProxySource.ts#AutoMovieGeometryProxySource.certifyView

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the decision whether a baked picture may stand for a surface in one view, and the bound of its error in pixels. `src/internal/proxy-source/certifyProxyView.ts` reads of the source only what `IProxyViewSource.ts` states: whether it is eligible, its digest and a radius. A descriptor of `prepare` has these, and so has a renderer that holds drawn buffers.

Render calls it. `src/internal/scene-assembly/prepareEnvironmentDrawGroups.ts` attaches a proxy to an occurrence. `src/internal/film-compositing/renderScenePass.ts` reads the size of the picture and passes it through `src/internal/image-proxy/collectImageProxyOverrides.ts`. `src/internal/image-proxy/prepareImageProxy.ts` turns camera and object into focal lengths, depths and directions in the frame of the object, and asks for at most half a pixel. It states `alphaUncertain` where `src/internal/image-proxy/prepareProxyNeighbors.ts` finds that another surface may reach the ball that holds the object and the plane of its picture. A refusal draws the original. The model may be anything, because only a sphere around it is known.

The boundary holds on both sides. Geometry receives numbers, digests and the name of the pass, and answers how far a point of the sphere can move in the picture. It reads no scene, bakes nothing and plans no pass. Perspective and orthographic views and every radius follow one bound. The angle is limited by the general rotation policy, which a caller can only tighten, and the pixels by the request. A film draws no proxy, because the bake of a proxy depends on earlier frames. That is a decision of Render about its frames and changes nothing in this answer.

"retains exact geometry for non-beauty passes, angle/parallax/relighting/alpha/temporal violations, and edit invalidation" in `src/render/AutoMovieGeometryProxySource.test.ts` covers the public call. "enforces camera angle, parallax, depth, alpha, relighting, temporal continuity, exact passes and edit invalidation through renderScenePass" in `packages/render/src/internal/image-proxy/imageProxy.test.ts` covers the caller. Neither has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An unsupported pass, an exact request, another projection, an edited source, another light and uncertain coverage or timing settle the answer before any frame is built. No geometry, picture or mass is computed.
- Shape construction: Reviewed and applied. One sphere stands for the triangles of the source.
- Spatial queries: Reviewed and inapplicable. No face is searched.
- Coupling: Reviewed and applied. The rotation between both cameras gives the angle including roll. The Frobenius norm of the difference of the two frames bounds what that rotation does to any unit vector, and twice the shift of the line of sight is kept as a lower limit for the depth. One difference serves both.
- Numerical decisions: Reviewed and applied. Focal lengths and depths lie strictly between zero and infinity. A caller can only tighten the general limit of half a degree. An infinite radius refuses the source. Between 2⁻¹²⁸ and 2¹²⁸ every product and quotient stays normal and is widened outward. Beyond that range, or within the rounding of the limit, `boundParallax` evaluates one fraction exactly and rounds it up.
- Approximation: Reviewed and applied. With focal length F, radius R, frame difference C, depth z now and b at the bake, a point moves in perspective by at most F·R·C·(1 + R/z)/z for the rotation and F·R²·|b − z|/((z + R)·z·b) for the magnification. In an orthographic view the bound is F·R·C.

Render supplies F as an upper bound. A perspective picture stretches away from its axis by at most the inverse square of the cosine to the farthest ray of the sphere, and `measureFocal` multiplies by that. It refuses a view whose farthest ray misses the picture plane, and an atlas whose texel would cover more than a pixel. Without a picture size a texel counts as a pixel. The test stage has to compare the bound with projected points at the border of a wide picture, for a close roll, a magnification on the axis and an infinite radius, and to add the picture size and the atlas limit to the Render case.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A decision reads scalars and builds nothing that could be shared. Render asks once per proxy and drawn view, bakes at most once and keeps the atlas while the digests agree. A changed camera needs a new decision and no bake. An edited source, material or light releases the atlas before the next question, and `certifyView` refuses unequal digests. The function keeps nothing, so a restored view gives the first answer.

- satisfied: true
