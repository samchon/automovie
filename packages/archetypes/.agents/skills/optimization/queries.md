# Queries

These rules govern the construction compiler and its services.

| Requested fact | Required work after input checks |
| --- | --- |
| Point or section on a generating surface | Evaluate the local formula at the requested coordinates. |
| Height of a face that a dimension states | Resolve the part that carries the face and read the dimension directly. Subtracting and adding the part's thickness can change rounding. |
| Lowest point on an upright circular wheel | Take the placed axle centre minus one radius along world up. Compare its height with level ground to test contact. |
| Surviving boundary or attachment | Include every join, cut or deformation that can alter the region, including later operations. |
| Delivered triangle | Follow the final tessellation, winding and index remapping. |
| Prescribed total mass | Read the accepted total directly. |
| One part's share of a fixed mass | Include every weight in the normalization. For uniform density use the part's volume divided by total contributing volume. |
| Centre of mass | Weight each placed centre by its mass. Stop before inertia unless requested. |

If drawing changes a boundary, capture the requested pre-draw boundary before continuing. A successful source query establishes nothing about a cut it skipped.
