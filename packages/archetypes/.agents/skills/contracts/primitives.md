# Archetype primitives

## No hidden calculation

Apply the [public API composition check](models.md#no-hidden-calculation) to each primitive and core operation. Trace each input to the public value or declaration it supplies. Vary it through an independent caller and check the effect.

For measures and materials, verify units, ranges, sources and the compiler's response to invalid values.

For sketches, distinguish passing supplied mesh data or symbolic profiles from sampling or meshing a shape locally.

For contacts, verify the local frame, dimensions, surface kind and permitted turns in the consuming assembly. Leave pose and alignment to the compiler.

For parts, follow the public names of ports, uses, keys, joints and seams. Bind or replace a part through that interface and check the resulting connections.

Verify that appearance and drawing choices change only the requested surfaces and preserve physical inputs.

For a partial result, combine valid and faulty requests. Check both the surviving changes and each finding. A coat for an unknown part must identify that part while valid coats take effect.
