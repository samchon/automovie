# src/film/AutoMovieEngineProjection.ts#AutoMovieEngineProjection.preparePerspectiveFrustumSphere

## @evidence contracts/development/common.md#meaningful-documentation

Preparation takes one resolved camera with its depth interval, field of view,
aspect and delivery crop. Hold the camera and lens fixed. The reader accepts a
world-space centre and radius in metres. A malformed crop is reported when a
read reaches its side planes.

## @evidence contracts/development/implementation.md#principled-implementation

The reader first uses the original radius and depth limits. It then uses the
same signed distance inequalities and arithmetic order as the single-sphere
query. The side factors normalize the plane normals to compare with a world
radius. A corner overlap is conservative, and equality at any plane admits the
sphere. A captured crop error is raised only by the side-plane calculation.

## @evidence contracts/development/implementation.md#efficient-algorithms

One preparation inverts the camera rotation, restates the delivery crop and
computes the four plane norms. Each sphere transforms only its own centre and
evaluates the applicable planes using the same fixed scalars. The analytic
formation query shares the reader across its chunks and heroes. The renderer
prepares it for the current camera only when there are placed heroes. The
reader retains a fixed camera position and a constant number of scalars, and
neither stores sphere results nor replaces earlier reads.
